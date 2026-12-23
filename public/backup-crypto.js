// Runs in the authenticated administrator's browser. The separate backup
// passphrase never goes to the server, localStorage, an analytics tool or a log.
const FORMAT="foni-encrypted-orders-v1",ITERATIONS=600000;
const AAD=new TextEncoder().encode(FORMAT);
const MAX_PLAINTEXT=6*1024*1024;
export const MAX_FILE_BYTES=9*1024*1024;
export const ORDER_COLUMNS=["reference","request_key","created_at","updated_at","customer_name","phone","area","notes","payment_method","payment_status","status","items_json","subtotal","quantity","payload_hash"];
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
function unhex(s,n){if(typeof s!=="string"||s.length!==n*2||!/^[0-9a-f]+$/.test(s))throw Error("Invalid backup file.");return Uint8Array.from(s.match(/../g),x=>parseInt(x,16));}
function encode64(bytes){let s="";for(let i=0;i<bytes.length;i+=32768)s+=String.fromCharCode(...bytes.subarray(i,i+32768));return btoa(s);}
function from64(s){if(typeof s!=="string"||s.length>MAX_FILE_BYTES||!s.length||s.length%4||!/^[A-Za-z0-9+/]+={0,2}$/.test(s))throw Error("Invalid backup file.");return Uint8Array.from(atob(s),x=>x.charCodeAt(0));}
const validDate=s=>typeof s==="string"&&Number.isFinite(Date.parse(s));
const positiveInt=n=>Number.isSafeInteger(n)&&n>0;
export function validateSnapshot(snapshot){
 if(!snapshot||snapshot.format!=="foni-order-snapshot-v1"||!validDate(snapshot.createdAt)||!Array.isArray(snapshot.orders)||snapshot.orders.length>1000||snapshot.orderCount!==snapshot.orders.length)throw Error("This is not a complete FONI order backup.");
 const refs=new Set(),keys=new Set();let quantity=0;
 for(const order of snapshot.orders){
  if(!order||Object.keys(order).length!==ORDER_COLUMNS.length||ORDER_COLUMNS.some(k=>!Object.hasOwn(order,k)))throw Error("Invalid order record.");
  if(!/^FONI-[A-F0-9]{12}$/.test(order.reference)||refs.has(order.reference)||!/^[a-f0-9-]{36}$/i.test(order.request_key)||keys.has(order.request_key)||!/^[a-f0-9]{64}$/.test(order.payload_hash)||!validDate(order.created_at)||!validDate(order.updated_at))throw Error("Invalid or duplicate order reference.");
  refs.add(order.reference);keys.add(order.request_key);
  if(ORDER_COLUMNS.filter(k=>!["subtotal","quantity"].includes(k)).some(k=>typeof order[k]!=="string")||!["Requested","Confirmed","In production","Ready","Completed","Cancelled"].includes(order.status)||!["Pending","Confirmed"].includes(order.payment_status)||!positiveInt(order.quantity)||!Number.isSafeInteger(order.subtotal)||order.subtotal<0)throw Error("Invalid order details.");
  let items;try{items=JSON.parse(order.items_json);}catch{throw Error("Invalid order items.");}
  if(!Array.isArray(items)||!items.length||items.length>80||items.some(i=>!i||!["id","name","kind","color","size","quality"].every(k=>typeof i[k]==="string")||!positiveInt(i.qty)||i.qty>20||!Number.isSafeInteger(i.unitPrice)||i.unitPrice<0||i.lineTotal!==i.unitPrice*i.qty))throw Error("Invalid order items.");
  if(items.reduce((s,i)=>s+i.qty,0)!==order.quantity||items.reduce((s,i)=>s+i.lineTotal,0)!==order.subtotal)throw Error("An order total does not match its items.");
  quantity+=order.quantity;
 }
 return {orderCount:snapshot.orders.length,quantity,createdAt:snapshot.createdAt};
}
async function derive(passphrase,salt){
 if(typeof passphrase!=="string"||passphrase.length<16||passphrase.length>256)throw Error("Use a separate backup passphrase of 16–256 characters.");
 const material=await crypto.subtle.importKey("raw",new TextEncoder().encode(passphrase),"PBKDF2",false,["deriveKey"]);
 return crypto.subtle.deriveKey({name:"PBKDF2",hash:"SHA-256",salt,iterations:ITERATIONS},material,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
}
export async function encryptSnapshot(snapshot,passphrase){
 validateSnapshot(snapshot);
 const payload=new TextEncoder().encode(JSON.stringify(snapshot));
 if(payload.byteLength>MAX_PLAINTEXT)throw Error("The backup is too large.");
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),key=await derive(passphrase,salt);
 const ciphertext=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:AAD,tagLength:128},key,payload));
 return JSON.stringify({format:FORMAT,kdf:"PBKDF2-SHA256",iterations:ITERATIONS,salt:hex(salt),iv:hex(iv),ciphertext:encode64(ciphertext)});
}
export async function decryptSnapshot(file,passphrase){
 if(typeof file!=="string"||file.length>MAX_FILE_BYTES)throw Error("The backup file is too large.");
 let envelope;try{envelope=JSON.parse(file);}catch{throw Error("This is not a FONI backup file.");}
 if(!envelope||envelope.format!==FORMAT||envelope.kdf!=="PBKDF2-SHA256"||envelope.iterations!==ITERATIONS)throw Error("Unsupported FONI backup format.");
 const salt=unhex(envelope.salt,16),iv=unhex(envelope.iv,12),ciphertext=from64(envelope.ciphertext);
 if(ciphertext.length>MAX_PLAINTEXT+16||ciphertext.length<16)throw Error("Invalid backup file.");
 const key=await derive(passphrase,salt);
 let snapshot;try{const decoded=await crypto.subtle.decrypt({name:"AES-GCM",iv,additionalData:AAD,tagLength:128},key,ciphertext);snapshot=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(decoded));}catch{throw Error("Incorrect passphrase or damaged backup file.");}
 validateSnapshot(snapshot);
 return snapshot;
}
