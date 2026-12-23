import { encryptSnapshot,decryptSnapshot,validateSnapshot,MAX_FILE_BYTES } from "./backup-crypto.js";
const $=id=>document.getElementById(id);
const status=(id,text,error=false)=>{const el=$(id);el.textContent=text;el.classList.toggle("error",error);};
const clear=ids=>ids.forEach(id=>$(id).value="");
$("backup-form").addEventListener("submit",async e=>{
 e.preventDefault();
 let passphrase=$("backup-password").value,confirm=$("backup-confirm").value;
 if(passphrase!==confirm){status("backup-status","The passphrases do not match.",true);return;}
 if(passphrase.trim().length<16){status("backup-status","Use at least 16 characters and keep the passphrase somewhere safe.",true);return;}
 const button=$("backup-download");button.disabled=true;clear(["backup-password","backup-confirm"]);confirm="";
 status("backup-status","Preparing your private order snapshot…");
 try{
  const res=await fetch("/api/admin/backup",{method:"POST",headers:{"X-FONI-Backup":"1"},cache:"no-store",credentials:"same-origin"});
  if(res.status===403){location.replace("/admin/orders");return;}
  const data=await res.json();if(!res.ok)throw Error(data.error||"Unable to prepare backup.");
  const info=validateSnapshot(data);status("backup-status","Encrypting the backup on this device…");
  const encrypted=await encryptSnapshot(data,passphrase);
  const url=URL.createObjectURL(new Blob([encrypted],{type:"application/octet-stream"})),a=document.createElement("a");
  a.href=url;a.download="FONI-orders-"+info.createdAt.replace(/[:.]/g,"-")+".foni-backup";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  status("backup-status","Encrypted file prepared for download: "+info.orderCount+" orders, "+info.quantity+" items. Check your Downloads folder, then verify the file below.");
 }catch(err){status("backup-status",err.message||"Unable to create the backup.",true);}
 finally{passphrase="";button.disabled=false;}
});
$("verify-form").addEventListener("submit",async e=>{
 e.preventDefault();const file=$("verify-file").files[0];let passphrase=$("verify-password").value;
 if(!file||file.size>MAX_FILE_BYTES){status("verify-status","Choose a valid FONI backup file under 9 MB.",true);return;}
 $("verify-button").disabled=true;clear(["verify-password"]);status("verify-status","Verifying the encrypted file on this device…");
 try{
  const data=await decryptSnapshot(await file.text(),passphrase),info=validateSnapshot(data);
  status("verify-status","Verified successfully. "+info.orderCount+" orders and "+info.quantity+" items, backed up "+new Date(info.createdAt).toLocaleString("en-GB",{timeZone:"Africa/Banjul",dateStyle:"medium",timeStyle:"short"})+". Your live database was not changed.");
 }catch(err){status("verify-status",err.message||"Verification failed.",true);}
 finally{passphrase="";$("verify-button").disabled=false;clear(["verify-file"]);}
});
