// Keep the server's authoritative catalogue in sync with the storefront.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const context=vm.createContext({document:{querySelector:()=>null},localStorage:{getItem:()=>null}});
vm.runInContext(fs.readFileSync(path.join(root,'public/store.js'),'utf8').split("$('#filters')?.addEventListener")[0],context);
const json=vm.runInContext('JSON.stringify({products:products.map(p=>({id:p.id,name:p.name,kind:p.kind||"shirt",price:unitPrice(p),sizes:sizeChoices(p),colors:colorChoices(p).map(c=>c.name)})),qualities,payments})',context);
fs.writeFileSync(path.join(root,'worker/catalogue.json'),JSON.stringify(JSON.parse(json),null,2)+'\n');
