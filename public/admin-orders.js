'use strict';
(() => {
 const $=id=>document.getElementById(id),statuses=['Requested','Confirmed','In production','Ready','Completed','Cancelled'],payments=['Pending','Confirmed'],money=n=>'D'+Number(n).toLocaleString('en-GB');
 const esc=value=>String(value??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
 const dt=value=>new Date(value).toLocaleString('en-GB',{timeZone:'Africa/Banjul',dateStyle:'medium',timeStyle:'short'});
 let orders=[],loading=false,view='orders',idleTimer;
 const lockDisplay=()=>{orders=[];$('dashboard').hidden=true;$('orders').replaceChildren();$('summary').replaceChildren();$('details').replaceChildren();$('events').replaceChildren();location.replace('/admin/orders');};
 function resetIdle(){clearTimeout(idleTimer);idleTimer=setTimeout(lockDisplay,20*60*1000+1000);}
 window.addEventListener('pageshow',e=>{if(e.persisted)lockDisplay();});
 const message=(s,error=false)=>{$('message').textContent=s;$('message').classList.toggle('error',error)};
 async function api(path,options){const res=await fetch(path,{cache:'no-store',...options});const data=await res.json();if(res.status===403){lockDisplay();throw new Error('Please unlock the dashboard again.');}if(!res.ok)throw new Error(data.error||'Unable to load orders.');resetIdle();return data;}
 async function load(){
  if(loading)return;loading=true;$('refresh').disabled=true;message('Loading orders…');
  try{
   let page=1,list=[],data;
   do{data=await api('/api/admin/orders?page='+page);list.push(...data.orders);page++;}while(data.orders.length===100&&list.length<data.total);
   orders=[...new Map(list.map(o=>[o.reference,o])).values()];$('dashboard').hidden=false;
   render();message(orders.length?'Updated just now.':'No order requests yet. New website orders will appear here automatically after refresh.');
  }catch(e){message(e.message,true);$('dashboard').hidden=true;}finally{loading=false;$('refresh').disabled=false;}
 }
 const options=(list,value)=>list.map(v=>'<option'+(v===value?' selected':'')+'>'+esc(v)+'</option>').join('');
 const table=(headers,rows)=>rows.length?'<div class="table-scroll"><table><thead><tr>'+headers.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(c=>'<td>'+esc(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':'<p class="empty">No matching items.</p>';
 function filtered(){
  const q=$('search').value.trim().toLowerCase(),status=$('status').value,payment=$('payment').value;
  return orders.filter(o=>(!status||o.status===status)&&(!payment||o.payment_status===payment)&&(!q||[o.reference,o.customer_name,o.phone,o.area,...o.items.flatMap(i=>[i.name,i.color,i.size,i.quality])].join(' ').toLowerCase().includes(q)));
 }
 function renderOrders(){
  const list=filtered();$('order-count').textContent=list.length+' order'+(list.length===1?'':'s')+' · '+list.reduce((s,o)=>s+o.quantity,0)+' items';
  $('orders').innerHTML=list.length?list.map(o=>'<article class="order"><div class="order-top"><div><div class="ref">'+esc(o.reference)+' · '+esc(dt(o.created_at))+'</div><h3>'+esc(o.customer_name)+'</h3></div><span class="badge">'+esc(o.status)+' · '+esc(o.payment_status==='Confirmed'?'Payment confirmed':'Payment pending')+'</span></div><p class="order-contact">Phone: '+esc(o.phone)+(o.area?' · Delivery: '+esc(o.area):'')+'</p>'+table(['Design','Colour','Size','Fabric','Qty','Price'],o.items.map(i=>[i.name,i.color,i.size,i.quality,i.qty,money(i.lineTotal)]))+'<p><strong>Estimated subtotal: '+money(o.subtotal)+'</strong> · '+esc(o.payment_method)+'</p>'+(o.notes?'<p class="note">Notes: '+esc(o.notes)+'</p>':'')+'<form class="order-controls" data-reference="'+esc(o.reference)+'"><label>Order status<select name="status">'+options(statuses,o.status)+'</select></label><label>Payment status<select name="payment">'+options(payments,o.payment_status)+'</select></label><button class="primary" type="submit">Save status</button></form></article>').join(''):'<p class="empty">No orders match your filters.</p>';
 }
 function productionLines(){
  const batch=$('batch').value,kind=$('kind').value;
  return orders.filter(o=>batch==='active'?['Confirmed','In production'].includes(o.status):batch==='all'?o.status!=='Cancelled':o.status===batch).flatMap(o=>o.items.filter(i=>!kind||i.kind===kind).map(i=>({o,i})));
 }
 function renderProduction(){
  const lines=productionLines(),groups=new Map;
  for(const {i} of lines){const key=JSON.stringify([i.name,i.color,i.size,i.quality]);const old=groups.get(key)||[i.name,i.color,i.size,i.quality,0];old[4]+=i.qty;groups.set(key,old);}
  $('batch-title').textContent='Production batch · '+$('batch').selectedOptions[0].textContent;
  $('batch-count').textContent=new Set(lines.map(({o})=>o.reference)).size+' orders · '+lines.reduce((n,{i})=>n+i.qty,0)+' total items';
  $('summary').innerHTML=table(['Design','Colour','Size','Fabric','Total quantity'],[...groups.values()].sort((a,b)=>a.slice(0,4).join(' ').localeCompare(b.slice(0,4).join(' '))));
  $('details').innerHTML=table(['Customer','Reference','Design','Colour','Size','Fabric','Qty'],lines.map(({o,i})=>[o.customer_name,o.reference,i.name,i.color,i.size,i.quality,i.qty]));
 }
 function render(){
  $('total').textContent=orders.length;$('pending').textContent=orders.filter(o=>o.status==='Requested').length;
  $('production').textContent=orders.filter(o=>['Confirmed','In production'].includes(o.status)).reduce((n,o)=>n+o.quantity,0);
  $('completed').textContent=orders.filter(o=>o.status==='Completed').length;renderOrders();renderProduction();
 }
 $('orders').addEventListener('submit',async e=>{
  e.preventDefault();const form=e.target,order=orders.find(o=>o.reference===form.dataset.reference);if(!order)return;
  const button=form.querySelector('button'),data=new FormData(form);button.disabled=true;
  try{const result=await api('/api/admin/orders/'+order.reference,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({status:data.get('status'),paymentStatus:data.get('payment'),updatedAt:order.updated_at})});order.status=result.status;order.payment_status=result.paymentStatus;order.updated_at=result.updatedAt;render();message(order.reference+' updated.');}
  catch(e){message(e.message,true);}finally{button.disabled=false;}
 });
 function tab(next){view=next;for(const k of ['orders','production','security','backup']){$(k+'-view').hidden=k!==view;$(k+'-tab').classList.toggle('active',k===view);$(k+'-tab').setAttribute('aria-pressed',String(k===view));}}
 $('orders-tab').onclick=()=>tab('orders');$('production-tab').onclick=()=>tab('production');$('refresh').onclick=load;
 async function loadSecurity(){
  $('security-status').textContent='Loading activity…';
  try{const data=await api('/api/admin/security');$('events').innerHTML=data.events.length?table(['Date and time','Activity','Details'],data.events.map(e=>[dt(e.created_at),e.event,e.detail||'—'])):'<p class="empty">No activity recorded yet. New actions will appear here.</p>';$('security-status').textContent='Showing up to 100 recent events.';}
  catch(e){$('security-status').textContent=e.message;}
 }
 $('backup-tab').onclick=()=>tab('backup');
 $('security-tab').onclick=()=>{tab('security');loadSecurity();};$('refresh-security').onclick=loadSecurity;
 $('lock-all').onclick=()=>{
  if(!window.confirm('Lock every FONI dashboard session, including this device?'))return;
  const form=document.querySelector('header form[action="/admin/lock"]'),button=document.createElement('button');
  button.type='submit';button.name='all';button.value='yes';button.hidden=true;form.appendChild(button);form.requestSubmit(button);
 };
 resetIdle();
 $('search').oninput=renderOrders;$('status').onchange=renderOrders;$('payment').onchange=renderOrders;$('batch').onchange=renderProduction;$('kind').onchange=renderProduction;
 function csv(filename,headers,rows){
  const cell=v=>{let s=String(v??'');if(/^[\s]*[=+@-]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
  const blob=new Blob(['\uFEFF'+[headers,...rows].map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 $('export-orders').onclick=()=>csv('FONI-orders.csv',['Reference','Date','Customer','Phone','Area','Design','Colour','Size','Fabric','Quantity','Unit price (GMD)','Line total (GMD)','Order status','Payment status','Preferred payment','Notes'],filtered().flatMap(o=>o.items.map(i=>[o.reference,dt(o.created_at),o.customer_name,o.phone,o.area,i.name,i.color,i.size,i.quality,i.qty,i.unitPrice,i.lineTotal,o.status,o.payment_status,o.payment_method,o.notes])));
 $('export-production').onclick=()=>csv('FONI-printing-list.csv',['Customer','Reference','Design','Colour','Size','Fabric','Quantity'],productionLines().map(({o,i})=>[o.customer_name,o.reference,i.name,i.color,i.size,i.quality,i.qty]));
 $('print').onclick=()=>window.print();
 load();
})();
