'use strict';
const PHONE='220833563418', EMAIL='paamatsanyang@gmail.com', PRICE=2200, MONEY=n=>'D'+n.toLocaleString('en-GB');
const REFUND_POLICY='Once payment has been received and processing has begun, orders are non-refundable for change-of-mind cancellations.';
const REFUND_RIGHTS='This policy does not limit your rights under applicable consumer law, including for defective, incorrect or undelivered items.';
function refundNotice(){return `<aside class="refund-notice" aria-label="Refund policy"><strong>Important — refund policy</strong><p>${REFUND_POLICY} Please double-check your colour, size and quantity before paying.</p><p>${REFUND_RIGHTS} <a href="contact.html#refund-policy" target="_blank" rel="noopener noreferrer">Read our refund policy</a>.</p></aside>`}
const products=[
{id:'jisoforaa',name:'Jisoforaa',meaning:'Unity',category:'people',tag:'First collection',description:'Jisoforaa celebrates unity and peace. The interlocked hands represent the bond between people, communities and generations — a reminder that we are stronger together.',card:'jisoforaa-v2-chocolate',approvedColors:true,colors:[{name:'Chocolate Brown',hex:'#513329',image:'jisoforaa-v2-chocolate'},{name:'Cream',hex:'#f5ebd7',image:'jisoforaa-v2-cream'},{name:'Olive Green',hex:'#404529',image:'jisoforaa-v2-olive'},{name:'Beige',hex:'#d8c1a0',image:'jisoforaa-v2-beige'}]},
{id:'foni-signature',name:'FONI Signature Logo Tee',meaning:'Land of Hope · Launch edition',category:'signature',tag:'Signature launch tee',description:'The main FONI logo shirt for our launch. The bold FONI wordmark and “land of hope” message celebrate the place that shaped our identity. An oversized tee with a contrasting ribbed neckline and sleeve trim, available in six original colourways.',card:'foni-signature-cream',approvedColors:true,colors:[{name:'Cream',hex:'#f5ebd7',image:'foni-signature-cream'},{name:'Beige',hex:'#d8c1a0',image:'foni-signature-beige'},{name:'Olive Green',hex:'#59643c',image:'foni-signature-olive'},{name:'Chocolate Brown',hex:'#513329',image:'foni-signature-chocolate'},{name:'Burgundy',hex:'#7c2438',image:'foni-signature-burgundy'},{name:'Black',hex:'#161616',image:'foni-signature-black'}]},
{id:'sita-juwo',name:'Sita Juwo',meaning:'Resilience',category:'nature',description:'Inspired by the baobab, a symbol of endurance and belonging. Its deep roots remind us to stand strong through every season and never forget where we come from.',tag:'Second collection',card:'sita-juwo-v2-cream',approvedColors:true,colors:[{name:'Cream',hex:'#e7dfca',image:'sita-juwo-v2-cream'}]},
{id:'faro-kono',name:'Faro Kono',meaning:'The rice field',category:'heritage',description:'A celebration of the rice fields and the women whose hard work sustains families and communities. Faro Kono honours everyday labour, perseverance and the beauty of our heritage.',tag:'Third collection',card:'faro-kono-v2-burgundy',approvedColors:true,colors:[{name:'Burgundy',hex:'#7c2438',image:'faro-kono-v2-burgundy'},{name:'Chocolate Brown',hex:'#54382a',image:'faro-kono-v2-chocolate'}]},
{id:'enaa',name:'ENaa',meaning:'Motherhood',category:'people',description:'A tribute to the love, courage and sacrifices of mothers. The mother-and-child artwork honours the women who carry us, shape us and give us our roots.',card:'enaa-black-card',colors:[{name:'Black',hex:'#161616',image:'enaa-black'}]},
{id:'ning-bara',name:'Ning Bara',meaning:'Honouring hard work',category:'heritage',description:'Ning Bara is a greeting that recognises the effort of hardworking people. This collection pays tribute to the farmer and the dignity of work that sustains generations.',card:'ning-cream',colors:[{name:'Cream',hex:'#e7dfca',image:'ning-cream'},{name:'Black',hex:'#171717',image:'ning-black'},{name:'Burgundy',hex:'#7c2438',image:'ning-burgundy'},{name:'Olive',hex:'#59643c',image:'ning-olive'},{name:'Chocolate',hex:'#54382a',image:'ning-brown'},{name:'Sand',hex:'#d5b184',image:'ning-sand'}]},
{id:'tendato',name:'Tendato',meaning:'In the stream',category:'nature',description:'Inspired by the fishermen and waterways of Foni. Tendato honours the quiet strength of people whose lives and livelihoods are connected to the stream.',card:'tendato-card',colors:[{name:'Cream',hex:'#e7dfca',image:'tendato'}]},
{id:'foni-caps',name:'FONI Cap Collection',meaning:'Signature accessories',category:'accessories',kind:'cap',price:1000,sizes:['Adjustable'],description:'The signature FONI cap features the embroidered FONI wordmark, palm-tree motif and side emblem. Choose from six colours.',card:'foni-cap-black',approvedColors:true,colors:[{name:'Black',hex:'#161616',image:'foni-cap-black'},{name:'Chocolate Brown',hex:'#513329',image:'foni-cap-chocolate'},{name:'Olive Green',hex:'#404529',image:'foni-cap-olive'},{name:'Cream',hex:'#f5ebd7',image:'foni-cap-cream'},{name:'Beige',hex:'#d8c1a0',image:'foni-cap-beige'},{name:'Burgundy',hex:'#7c2438',image:'foni-cap-burgundy'}]}
];

// Designs available for order requests are listed above. Upcoming collections cannot be ordered.
const upcoming=[
 {id:'panjack',name:'Panjack',meaning:'Hope',category:'people',card:'panjack',description:'A Jola expression of hope: it shall all be well.'},
 {id:'chosaan',name:'Chosaan',meaning:'Heritage',category:'heritage',card:'chosaan-v2-olive',description:'A tribute to heritage through the canoe and the stream.'},
 {id:'duto-koto',name:'Duto Koto',meaning:'Under the mango tree',category:'people',card:null,description:'Celebrating community, conversation and shade beneath the mango tree.'},
 {id:'kabandaak',name:'Kabandaak',meaning:'The climbing strap',category:'heritage',card:null,description:'Honouring the ingenuity and skill of palm-tree climbers.'}
].map(p=>({...p,status:'upcoming'}));
products.forEach(p=>p.status='catalogue');
const collections=[...products,...upcoming];
const sizes=['S','M','L','XL','XXL','3XL'];
const requestedColors=[
 {name:'Black',hex:'#161616'},{name:'White',hex:'#fff'},{name:'Chocolate',hex:'#513329'},
 {name:'Green',hex:'#38543b'},{name:'Cream',hex:'#e7dfca'},{name:'Burgundy',hex:'#7c2438'}
];
const qualities=['No preference','Standard','Premium','Heavyweight'];
const payments=['Wave Gambia','APS','Credit/debit card','Discuss with FONI'];
const $=s=>document.querySelector(s), asset=s=>'assets/'+s+'.webp';
const productDialog=$('#product-dialog'),bagDialog=$('#bag-dialog');
const productById=id=>products.find(p=>p.id===id);
const unitPrice=p=>p.price??PRICE;
const sizeChoices=p=>p.sizes??sizes;
const productType=p=>p.kind==='cap'?'Embroidered cap':'Oversized tee';
const lineTotal=i=>unitPrice(productById(i.id))*i.qty;
const orderSubtotal=items=>items.reduce((sum,i)=>sum+lineTotal(i),0);
const collectionById=id=>collections.find(p=>p.id===id);
const colorChoices=p=>p.approvedColors?p.colors:[...p.colors,...requestedColors.filter(c=>!p.colors.some(pc=>pc.name===c.name))];
const findColor=(p,name)=>colorChoices(p).find(c=>c.name===name);
const pickImage=(p,color)=>findColor(p,color)?.image||p.card;
let filter='all',collectionFilter='all',selected=null;
function readLocal(key,fallback){try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return fallback}}
function writeLocal(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}}
let bag=readLocal('foni-bag-v1',[]);
bag=Array.isArray(bag)?bag.map(i=>i&&i.color==='Chocolate'&&['jisoforaa','faro-kono'].includes(i.id)?{...i,color:'Chocolate Brown'}:i).filter(i=>i&&productById(i.id)&&findColor(productById(i.id),i.color)&&sizeChoices(productById(i.id)).includes(i.size)&&Number.isInteger(i.qty)&&i.qty>0&&i.qty<=20).slice(0,80).map(i=>({...i,quality:qualities.includes(i.quality)?i.quality:'No preference'})):[];
let saved=readLocal('foni-saved-v1',[]);
saved=Array.isArray(saved)?[...new Set(saved.map(id=>id==='kabekel'?'foni-caps':id).filter(id=>collectionById(id)))]:[];
let checkout={name:'',phone:'',area:'',notes:'',payment:'Discuss with FONI'};
let submitting=false, pendingOrder=null, orderReceipt=null;

function saveBag(){writeLocal('foni-bag-v1',bag);$('#bag-count').textContent=bag.reduce((sum,i)=>sum+i.qty,0)}
function saveButton(p,detail=false){const on=saved.includes(p.id);return `<button type="button" class="${detail?'save-detail':'save-icon'} ${on?'is-saved':''}" data-save="${p.id}" aria-label="${on?'Remove':'Save'} ${p.name}${on?' from saved items':' to saved items'}" aria-pressed="${on}"><span aria-hidden="true">${on?'♥':'♡'}</span>${detail?'<span>'+(on?'Saved to favourites':'Save for later')+'</span>':''}</button>`}
function refreshSavedControls(){document.querySelectorAll('[data-save]').forEach(b=>{const savedState=saved.includes(b.dataset.save),p=collectionById(b.dataset.save);b.classList.toggle('is-saved',savedState);b.setAttribute('aria-pressed',String(savedState));b.setAttribute('aria-label',(savedState?'Remove ':'Save ')+p.name+(savedState?' from saved items':' to saved items'));b.firstElementChild.textContent=savedState?'♥':'♡';if(b.classList.contains('save-detail'))b.lastElementChild.textContent=savedState?'Saved to favourites':'Save for later'});$('#saved-count').textContent=saved.length}
function toggleSave(id){const p=collectionById(id);if(!p)return;const was=saved.includes(id);saved=was?saved.filter(x=>x!==id):[...saved,id];const ok=writeLocal('foni-saved-v1',saved);renderSaved();refreshSavedControls();showToast(was?'Removed from saved items':ok?p.name+' saved for later':p.name+' saved for this session only')}
function showToast(message){const el=$('#toast');el.textContent=message;el.classList.add('visible');clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>el.classList.remove('visible'),2600)}
function productCard(p){return `<article class="product"><div class="card-image-wrap"><button class="product-img" data-product="${p.id}" aria-label="Explore ${p.name} collection"><img src="${asset(p.card)}" alt="${p.name} ${productType(p)} design preview" loading="lazy">${p.tag?`<span class="tag">${p.tag}</span>`:''}</button>${saveButton(p)}</div><div class="product-info"><div class="product-name"><h3>${p.name}</h3><strong>${MONEY(unitPrice(p))}</strong></div><p class="meaning">${p.meaning} · ${productType(p)}</p><div class="swatch-row" aria-label="Colour options">${colorChoices(p).slice(0,8).map(c=>`<span class="swatch-small" style="background:${c.hex}" title="${c.name}"></span>`).join('')}</div><button class="product-action" data-product="${p.id}">Select options</button></div></article>`}
function renderProducts(){const container=$('#products');if(!container)return;
 const search=($('#shop-search')?.value||'').trim().toLowerCase(),color=$('#shop-color')?.value||'',size=$('#shop-size')?.value||'',sort=$('#shop-sort')?.value||'featured';
 let list=products.filter(p=>(filter==='all'||filter===p.category)&&(!search||(p.name+' '+p.meaning+' '+p.description).toLowerCase().includes(search))&&(!color||findColor(p,color))&&(!size||sizeChoices(p).includes(size)));
 if(sort==='az')list.sort((a,b)=>a.name.localeCompare(b.name));if(sort==='za')list.sort((a,b)=>b.name.localeCompare(a.name));if(container.dataset.limit)list=list.slice(0,Number(container.dataset.limit));
 const count=$('#product-count');if(count)count.textContent=list.length+' design'+(list.length===1?'':'s');
 container.innerHTML=list.length?list.map(productCard).join(''):'<p class="empty-products">No collections match these filters. Try another search.</p>';
}
function collectionCard(p){const isUpcoming=p.status==='upcoming';return `<article class="collection-card"><div class="collection-card-media card-image-wrap">${p.card?`<img src="${asset(p.card)}" alt="${p.name} collection design preview" loading="lazy">`:`<div class="collection-concept" aria-label="${p.name} concept, artwork not yet available"><span class="concept-name">${p.name}</span><span class="concept-label">Design in development</span></div>`}<span class="collection-status ${isUpcoming?'upcoming-status':''}">${isUpcoming?'Coming soon':'Order requests'}</span>${saveButton(p)}</div><div class="collection-card-copy"><p class="eyebrow dark">${p.meaning}</p><h3>${p.name}</h3><p>${p.description}</p>${isUpcoming?'':`<div class="collection-price"><strong>${MONEY(unitPrice(p))}</strong><span>Catalogue price · ${productType(p)}</span></div>`}${isUpcoming?`<a class="primary outline" href="https://wa.me/${PHONE}?text=${encodeURIComponent('Hello FONI! Please keep me updated about '+p.name+' when it launches.')}" target="_blank" rel="noopener noreferrer">Ask for launch updates</a>`:`<button class="primary" data-product="${p.id}">Explore &amp; customise</button>`}</div></article>`}
function renderCollections(){
 const el=$('#collection-grid');if(!el)return;
 const search=($('#collection-search')?.value||'').trim().toLowerCase(),category=$('#collection-category')?.value||'',color=$('#collection-color')?.value||'',size=$('#collection-size')?.value||'',sort=$('#collection-sort')?.value||'featured';
 const list=collections.filter(p=>(collectionFilter==='all'||p.status===collectionFilter)&&(!search||(p.name+' '+p.meaning+' '+p.description).toLowerCase().includes(search))&&(!category||p.category===category)&&(!color||(p.status==='catalogue'&&findColor(p,color)))&&(!size||(p.status==='catalogue'&&sizeChoices(p).includes(size))));
 if(sort==='az')list.sort((a,b)=>a.name.localeCompare(b.name));if(sort==='za')list.sort((a,b)=>b.name.localeCompare(a.name));
 $('#collection-count').textContent=list.length+' collection'+(list.length===1?'':'s');
 el.innerHTML=list.length?list.map(collectionCard).join(''):'<p class="empty-products">No collections match these filters. Try another search or clear a filter.</p>';
}
function renderSaved(){const el=$('#saved-items');if(!el)return;el.innerHTML=saved.length?saved.map(collectionById).map(collectionCard).join(''):'<div class="saved-empty"><span aria-hidden="true">♡</span><h2>No saved items yet.</h2><p>Tap the heart on any collection to save it for later.</p><a class="primary" href="collections.html">Explore collections</a></div>'}
function paymentOptions(value){return payments.map(name=>`<option value="${name}" ${name===value?'selected':''}>${name}</option>`).join('')}
// Each selected colour contains an independent size choice for every shirt.
function newSelection(p,payment){
 const state={product:p,previewColor:p.colors[0].name,variants:[],payment};
 if(colorChoices(p).length===1)toggleSelectionColor(state,p.colors[0].name);
 return state;
}
function toggleSelectionColor(state,name){
 if(!findColor(state.product,name))return;
 const index=state.variants.findIndex(v=>v.color===name);
 if(index>=0)state.variants.splice(index,1);
 else state.variants.push({color:name,unitSizes:[state.product.kind==='cap'?state.product.sizes[0]:null],quality:state.variants[0]?.quality||'No preference'});
 state.previewColor=name;
}
function selectionItems(state=selected){
 // Shirts with matching colour, size and fabric become a single quantity line.
 return state.variants.flatMap(v=>{
  const counts=new Map();
  for(const size of v.unitSizes)counts.set(size,(counts.get(size)||0)+1);
  return [...counts].map(([size,qty])=>({id:state.product.id,color:v.color,size,qty,quality:v.quality}));
 });
}
function selectionQuantity(state=selected){return state.variants.reduce((n,v)=>n+v.unitSizes.length,0)}
function selectionReady(state=selected){return Boolean(state?.variants.length)&&state.variants.every(v=>v.unitSizes.length>=1&&v.unitSizes.length<=20&&v.unitSizes.every(size=>sizeChoices(state.product).includes(size))&&findColor(state.product,v.color)&&qualities.includes(v.quality))}
function setAllSizes(state,size){if(sizeChoices(state.product).includes(size))state.variants.forEach(v=>v.unitSizes.fill(size))}
function setVariant(state,index,field,value,unitIndex=0){
 const v=state.variants[index];if(!v)return;
 if(field==='size'&&Number.isInteger(unitIndex)&&unitIndex>=0&&unitIndex<v.unitSizes.length&&sizeChoices(state.product).includes(value))v.unitSizes[unitIndex]=value;
 if(field==='quality'&&qualities.includes(value))v.quality=value;
 if(field==='quantity'&&Number.isInteger(value)){
  const qty=Math.max(1,Math.min(20,value));
  if(qty<v.unitSizes.length)v.unitSizes.length=qty;
  while(v.unitSizes.length<qty)v.unitSizes.push(state.product.kind==='cap'?state.product.sizes[0]:null);
 }
}
function mergeSelection(existing,rows){
 // Modify a working copy only; refuse the whole addition rather than silently dropping items.
 const next=existing.map(i=>({...i}));
 for(const row of rows){
  const same=i=>i.id===row.id&&i.color===row.color&&i.size===row.size&&i.quality===row.quality;
  let item=next.find(same);
  const total=next.filter(same).reduce((n,i)=>n+i.qty,0)+row.qty;
  if(total>20)throw new Error('Maximum 20 per colour, size and fabric combination. Adjust the quantity in your bag.');
  if(item)item.qty+=row.qty;else next.push({...row});
 }
 if(next.length>80)throw new Error('Your bag can contain up to 80 item options. Remove a line or place a separate request.');
 return next;
}
function changeBagUnitSize(items,index,size){
 const row=items[index],p=row&&productById(row.id);
 if(!p||!sizeChoices(p).includes(size)||row.size===size)return items;
 const next=items.map(i=>({...i}));
 if(--next[index].qty===0)next.splice(index,1);
 return mergeSelection(next,[{...row,size,qty:1}]);
}
function sizeOptions(p,current,placeholder='Choose size'){
 return '<option value="" disabled '+(!current?'selected':'')+'>'+placeholder+'</option>'+sizeChoices(p).map(size=>`<option value="${size}" ${size===current?'selected':''}>${size}</option>`).join('');
}
function variantRow(p,v,index){
 const isCap=p.kind==='cap',c=findColor(p,v.color),qty=v.unitSizes.length;
 return `<div class="variant-row"><div class="variant-header"><div class="variant-color"><span class="color-dot" style="background:${c.hex}"></span><strong>${v.color}</strong></div><strong>${MONEY(unitPrice(p)*qty)}</strong></div><div class="variant-fields"><div class="variant-quantity"><span>Quantity</span><div class="qty"><button type="button" data-variant-minus="${index}" aria-label="Decrease ${v.color} quantity" ${qty===1?'disabled':''}>−</button><output aria-label="${v.color} quantity">${qty}</output><button type="button" data-variant-plus="${index}" aria-label="Increase ${v.color} quantity" ${qty>=20?'disabled':''}>+</button></div></div>${isCap?'<div class="variant-adjustable">Size: Adjustable</div>':`<div class="variant-sizes" role="group" aria-label="Sizes for ${v.color}">${qty>1?'<p>Choose a size for each shirt</p>':''}<div class="unit-size-grid">${v.unitSizes.map((size,unit)=>`<label class="detail-field">${qty===1?'Size':'Shirt '+(unit+1)+' size'}<select data-variant-size="${index}" data-unit-index="${unit}" aria-label="${v.color} shirt ${unit+1} size">${sizeOptions(p,size)}</select></label>`).join('')}</div></div><label class="detail-field variant-fabric">Fabric<select data-variant-quality="${index}" aria-label="Fabric for ${v.color}">${qualities.map(q=>`<option ${q===v.quality?'selected':''}>${q}</option>`).join('')}</select></label>`}</div></div>`;
}
function renderDetail(focusSelector){
 const {product:p,previewColor:color,variants,payment}=selected,c=findColor(p,color),actual=Boolean(c.image),isCap=p.kind==='cap';
 const qty=selectionQuantity(),ready=selectionReady(),selectedNames=new Set(variants.map(v=>v.color));
 const unitSizes=variants.flatMap(v=>v.unitSizes),sharedSize=unitSizes.length&&unitSizes.every(size=>size===unitSizes[0])?unitSizes[0]:null;
 $('#product-detail').innerHTML=`<div class="detail-layout"><div class="detail-visual"><div class="detail-image ${isCap?'cap-detail':['enaa','sita-juwo','faro-kono','tendato'].includes(p.id)?'landscape':''}"><img src="${asset(pickImage(p,color))}" alt="${p.name} ${actual?'in '+color:'reference design'}"></div><div class="selected-colour-preview"><span class="large-swatch" style="background:${c.hex}"></span><div><strong>${color}</strong><p>${actual?'Colour preview':'Requested colour · reference image only'}${selectedNames.has(color)?' · selected':''}</p></div></div></div><div class="detail-copy"><p class="eyebrow dark">${p.meaning} · ${productType(p)}</p><h2 id="detail-title">${p.name}</h2><div class="price">${MONEY(unitPrice(p))} <small>per ${isCap?'cap':'shirt'} · catalogue price</small></div><p>${p.description}</p>
 <h3>Choose colours</h3><p class="small-note multi-colour-help">Select colours, then set the quantity and choose a size for each shirt. Tap a colour again to remove it.</p><div class="options multi-colour-options" aria-label="Select one or more colours">${colorChoices(p).map((c,index)=>`<button type="button" class="option color-option ${selectedNames.has(c.name)?'selected':''}" data-color-index="${index}" aria-pressed="${selectedNames.has(c.name)}"><span class="color-dot" style="background:${c.hex}"></span>${c.name}<span class="colour-check" aria-hidden="true">${selectedNames.has(c.name)?'✓':'+'}</span></button>`).join('')}</div>
 <div class="variant-summary" aria-live="polite"><strong>${variants.length} colour${variants.length===1?'':'s'} selected · ${qty} item${qty===1?'':'s'}</strong><strong>${MONEY(qty*unitPrice(p))}</strong></div>
 ${variants.length?`${!isCap&&qty>1?`<label class="detail-field bulk-size">Apply one size to all shirts<select id="detail-all-size">${sizeOptions(p,sharedSize,'Choose one size for all')}</select></label>`:''}<div class="variant-list">${variants.map((v,i)=>variantRow(p,v,i)).join('')}</div>`:'<p class="empty-variants">Choose a colour above to add it to your order.</p>'}
 <p class="small-note">${isCap?'Actual availability and fit will be confirmed by FONI.':'Fabric and custom colour availability and pricing must be confirmed by FONI.'}</p>
 <label class="detail-field">Preferred payment method<select id="detail-payment">${paymentOptions(payment)}</select></label>
 <p class="small-note">Payment selection only. Pay after FONI confirms your order and provides instructions.</p>
 <div class="detail-actions"><button class="primary send-order" id="send-direct" ${ready?'':'disabled'}>Continue to order · ${qty} item${qty===1?'':'s'}</button><button class="primary outline" id="add-to-bag" ${ready?'':'disabled'}>Add to bag · ${MONEY(qty*unitPrice(p))}</button>${saveButton(p,true)}</div>
 <p class="small-note">${!variants.length?'Select at least one colour to continue. ':!ready?'Choose a size for every shirt. ':'Continue to enter your contact details and save your order request. '}FONI can reply through WhatsApp or email. No payment has been collected.</p></div></div>`;
 if(focusSelector)$('#product-detail').querySelector(focusSelector)?.focus({preventScroll:true});
}
function openProduct(id){const p=productById(id);if(!p)return;selected=newSelection(p,checkout.payment);renderDetail();if(!productDialog.open)productDialog.showModal()}
function addToBag(){
 if(submitting||!selectionReady())return;
 const rows=selectionItems(),count=selectionQuantity();
 try{bag=mergeSelection(bag,rows)}catch(e){showToast(e.message);return}
 orderReceipt=null;checkout.payment=selected.payment;saveBag();productDialog.close();openBag();
 showToast(count+' item'+(count===1?'':'s')+' added to bag');
}
function orderText(items,info,reference){const total=orderSubtotal(items);return ['Hello FONI! I would like to request an order.',reference?'Order reference: '+reference:'','','ORDER DETAILS',...items.map(i=>`• ${productById(i.id).name} | Colour: ${i.color} | Size: ${i.size} ${productById(i.id).kind==='cap'?'':' | Fabric: '+i.quality} | Quantity: ${i.qty} | Estimated price: ${MONEY(lineTotal(i))}`),'','Estimated subtotal: '+MONEY(total),'Preferred payment: '+info.payment,'Payment status: NOT PAID — awaiting confirmed total and instructions.','Refund policy: '+REFUND_POLICY+' '+REFUND_RIGHTS,info.name?'Name: '+info.name:'',info.phone?'WhatsApp/phone: '+info.phone:'',info.area?'Delivery area: '+info.area:'',info.notes?'Notes: '+info.notes:'','Please confirm availability, fabric, price, delivery and payment instructions.'].filter((v,i,a)=>v!==''||i===1||a[i-1]!=='').join('\n')}
function openWhatsApp(message){window.open('https://wa.me/'+PHONE+'?text='+encodeURIComponent(message),'_blank','noopener,noreferrer')}
function orderEmailUrl(reference,message){return 'mailto:'+EMAIL+'?subject='+encodeURIComponent('FONI order request · '+reference)+'&body='+encodeURIComponent(message.replace(/\r?\n/g,'\r\n'))}
function openOrderEmail(reference,message){window.location.href=orderEmailUrl(reference,message)}
function openBag(){if(productDialog.open)productDialog.close();renderBag();if(!bagDialog.open)bagDialog.showModal()}
function renderBag(){
 const content=$('#bag-content'),footer=$('#bag-footer');
 if(orderReceipt&&!bag.length){renderReceipt();return}
 if(!bag.length){content.innerHTML='<div class="bag-empty"><p>Your bag is empty.</p><button class="primary" id="browse-more">Explore the collections</button></div>';footer.innerHTML='';return}
 content.innerHTML='<div class="bag-list">'+bag.map((i,index)=>{const p=productById(i.id);return `<div class="bag-item"><img src="${asset(pickImage(p,i.color))}" alt="${p.name} reference design"><div><h3>${p.name}</h3><p>${i.color} · ${i.size}${p.kind==='cap'?'':' · '+i.quality}</p><div class="qty"><button data-minus="${index}" aria-label="Decrease ${p.name} quantity" ${i.qty===1?'disabled':''}>−</button><output>${i.qty}</output><button data-plus="${index}" aria-label="Increase ${p.name} quantity" ${i.qty>=20?'disabled':''}>+</button></div>${p.kind==='cap'?'':`<label class="bag-size-change">Change ${i.qty>1?'one shirt’s':'shirt'} size<select data-bag-size="${index}" aria-label="Change one ${i.color} ${p.name} shirt size"><option value="" selected disabled>Choose new size</option>${sizeChoices(p).filter(size=>size!==i.size).map(size=>`<option value="${size}">${size}</option>`).join('')}</select></label>`}<br><button class="remove" data-remove="${index}">Remove</button></div><div class="bag-item-price">${MONEY(lineTotal(i))}</div></div>`}).join('')+'</div>';
 const total=orderSubtotal(bag);
 footer.innerHTML=`<div class="bag-footer"><div class="subtotal"><span>Estimated subtotal</span><span>${MONEY(total)}</span></div><p>Availability, fabric choice, final pricing and delivery will be confirmed by FONI. No payment is collected here.</p><form id="checkout-form"><div class="checkout-fields"><div><label for="customer-name">Your name</label><input id="customer-name" maxlength="100" autocomplete="name" required placeholder="Full name"></div><div><label for="customer-phone">WhatsApp or phone number</label><input id="customer-phone" type="tel" maxlength="35" autocomplete="tel" required placeholder="+220 ..."></div><div><label for="customer-area">Delivery area (optional)</label><input id="customer-area" maxlength="100" autocomplete="address-level2" placeholder="Town or area"></div><div><label for="customer-notes">Order notes (optional)</label><textarea id="customer-notes" maxlength="500" placeholder="Any preferences or questions"></textarea></div><div><label for="customer-payment">Preferred payment method</label><select id="customer-payment">${paymentOptions(checkout.payment)}</select></div></div><div class="payment-notice"><strong>Payment pending</strong><p>Wave Gambia, APS and credit/debit card checkout will be connected after merchant setup. Do not enter card details or PINs. Wait for FONI's confirmed payment instructions.</p></div><p class="small-note">We save your contact and order details privately so FONI can confirm and fulfil your request.</p>${refundNotice()}<button class="primary send-order" type="submit" id="save-order">Place order request</button><p id="order-error" role="alert" hidden></p><button type="button" class="primary outline" id="copy-order">Copy draft summary</button></form><p class="small-note">After saving, share your order via WhatsApp or email to discuss confirmation and delivery.</p></div>`;
 $('#customer-name').value=checkout.name;$('#customer-phone').value=checkout.phone;$('#customer-area').value=checkout.area;$('#customer-notes').value=checkout.notes;
}
function readCheckout(){if($('#customer-name'))checkout={name:$('#customer-name').value,phone:$('#customer-phone').value,area:$('#customer-area').value,notes:$('#customer-notes').value,payment:$('#customer-payment').value}}

function renderReceipt(){
 const content=$('#bag-content'),footer=$('#bag-footer');
 if(!orderReceipt)return;
 content.innerHTML='<div class="bag-empty order-receipt"><p class="eyebrow dark">Order request saved</p><h2>Thank you for your order.</h2><p>Keep your order reference:</p><strong id="receipt-ref"></strong><p>Estimated subtotal: <strong id="receipt-total"></strong></p><p>FONI will confirm availability, delivery and payment. No payment has been collected.</p></div>';
 $('#receipt-ref').textContent=orderReceipt.reference;$('#receipt-total').textContent=MONEY(orderReceipt.subtotal);
 footer.innerHTML='<div class="bag-footer">'+refundNotice()+'<button class="primary" id="receipt-whatsapp">Send via WhatsApp</button><button class="primary outline" id="receipt-email">Send via email</button><p class="small-note">Choose either or both options. Your order is already saved; the message opens for you to review and send. If your app cannot open the full summary, copy it below.</p><button class="primary outline" id="receipt-copy">Copy order reference and summary</button><button class="primary outline" id="browse-more">Continue shopping</button></div>';
}
async function submitOrder(){
 if(submitting||!bag.length)return;
 const form=$('#checkout-form');if(!form?.reportValidity())return;
 const snapshot={...checkout,items:bag.map(i=>({...i}))};
 const fingerprint=JSON.stringify(snapshot);
 if(!pendingOrder||pendingOrder.fingerprint!==fingerprint)pendingOrder={fingerprint,requestKey:crypto.randomUUID()};
 submitting=true;
 const button=$('#save-order'),error=$('#order-error');button.disabled=true;button.textContent='Saving order…';error.hidden=true;
 try{
  const response=await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...snapshot,requestKey:pendingOrder.requestKey})});
  const result=await response.json();
  if(!response.ok||!result.reference)throw new Error(result.error||'Could not save your order. Please retry.');
  orderReceipt={reference:result.reference,subtotal:result.subtotal,message:orderText(snapshot.items,snapshot,result.reference)};
  pendingOrder=null;bag=[];saveBag();checkout={name:'',phone:'',area:'',notes:'',payment:'Discuss with FONI'};renderReceipt();
 }catch(e){
   error.textContent=e instanceof Error?e.message:'Could not save your order. Please retry.';
   error.hidden=false;button.disabled=false;button.textContent='Place order request';
 }finally{submitting=false;}
}

$('#filters')?.addEventListener('click',e=>{const b=e.target.closest('[data-filter]');if(!b)return;filter=b.dataset.filter;document.querySelectorAll('#filters .filter').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b))});renderProducts()});
$('#collection-filters')?.addEventListener('click',e=>{const b=e.target.closest('[data-status]');if(!b)return;collectionFilter=b.dataset.status;document.querySelectorAll('#collection-filters .filter').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b))});renderCollections()});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.save){toggleSave(b.dataset.save);return}if(b.dataset.product){openProduct(b.dataset.product);return}});
productDialog.addEventListener('change',e=>{
 if(!selected)return;const t=e.target;
 if(t.id==='detail-payment'){selected.payment=t.value;return}
 if(t.id==='detail-all-size'){setAllSizes(selected,t.value);renderDetail('#detail-all-size');return}
 if(t.dataset.variantSize!==undefined){setVariant(selected,Number(t.dataset.variantSize),'size',t.value,Number(t.dataset.unitIndex));renderDetail(`[data-variant-size="${t.dataset.variantSize}"][data-unit-index="${t.dataset.unitIndex}"]`)}
 if(t.dataset.variantQuality!==undefined){setVariant(selected,Number(t.dataset.variantQuality),'quality',t.value);renderDetail(`[data-variant-quality="${t.dataset.variantQuality}"]`)}
});
productDialog.addEventListener('click',e=>{
 if(e.target===productDialog){productDialog.close();return}const b=e.target.closest('button');if(!b||!selected)return;
 if(b.id==='close-product'){productDialog.close();return}
 if(b.id==='add-to-bag'||b.id==='send-direct'){addToBag();return}
 if(b.dataset.colorIndex!==undefined){
  const index=Number(b.dataset.colorIndex),color=colorChoices(selected.product)[index];if(!color)return;
  toggleSelectionColor(selected,color.name);renderDetail(`[data-color-index="${index}"]`);return;
 }
 const index=b.dataset.variantMinus??b.dataset.variantPlus;
 if(index!==undefined){
  const i=Number(index),v=selected.variants[i];if(!v)return;
  const field=b.dataset.variantMinus!==undefined?'variant-minus':'variant-plus';
  setVariant(selected,i,'quantity',v.unitSizes.length+(field==='variant-minus'?-1:1));renderDetail(`[data-${field}="${i}"]`);
 }
});
$('#open-bag').addEventListener('click',openBag);$('#footer-bag').addEventListener('click',openBag);$('#close-bag').addEventListener('click',()=>{if(submitting)return;readCheckout();bagDialog.close()});
bagDialog.addEventListener('click',e=>{if(e.target===bagDialog){if(submitting)return;readCheckout();bagDialog.close();return}const b=e.target.closest('button');if(!b)return;
 if(b.id==='browse-more'){orderReceipt=null;bagDialog.close();location.href='collections.html';return}
 if(b.id==='receipt-whatsapp'&&orderReceipt){openWhatsApp(orderReceipt.message);return}
 if(b.id==='receipt-email'&&orderReceipt){openOrderEmail(orderReceipt.reference,orderReceipt.message);return}
 if(b.id==='receipt-copy'&&orderReceipt){navigator.clipboard?.writeText(orderReceipt.message).then(()=>showToast('Order reference and details copied')).catch(()=>showToast('Could not copy. Please use WhatsApp or email.'));return}
 if(submitting)return
 if(b.id==='copy-order'){readCheckout();if(navigator.clipboard)navigator.clipboard.writeText(orderText(bag,checkout)).then(()=>showToast('Order summary copied')).catch(()=>showToast('Could not copy. Use WhatsApp instead.'));else showToast('Clipboard unavailable. Use WhatsApp instead.');return}
 const idx=b.dataset.remove??b.dataset.plus??b.dataset.minus;if(idx!==undefined){readCheckout();const i=Number(idx);if(!bag[i])return;if(b.dataset.remove!==undefined)bag.splice(i,1);else if(b.dataset.plus!==undefined)bag[i].qty=Math.min(20,bag[i].qty+1);else bag[i].qty=Math.max(1,bag[i].qty-1);saveBag();renderBag()}
});
bagDialog.addEventListener('change',e=>{
 const t=e.target;if(submitting||t.dataset.bagSize===undefined)return;
 readCheckout();
 try{bag=changeBagUnitSize(bag,Number(t.dataset.bagSize),t.value);saveBag();renderBag()}catch(err){t.value='';showToast(err.message)}
});
bagDialog.addEventListener('submit',e=>{if(e.target.id!=='checkout-form')return;e.preventDefault();readCheckout();if(bag.length)submitOrder()});
bagDialog.addEventListener('cancel',e=>{if(submitting)e.preventDefault();else readCheckout()});
['shop-search','shop-color','shop-size','shop-sort'].forEach(id=>document.getElementById(id)?.addEventListener(id==='shop-search'?'input':'change',renderProducts));
['collection-search','collection-category','collection-color','collection-size','collection-sort'].forEach(id=>document.getElementById(id)?.addEventListener(id==='collection-search'?'input':'change',renderCollections));
renderProducts();renderCollections();renderSaved();saveBag();refreshSavedControls();
if($('#cap-feature-price'))$('#cap-feature-price').textContent=MONEY(unitPrice(productById('foni-caps')));
