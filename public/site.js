'use strict';
(() => {
 const defaults={theme:'signature',fontSize:'normal',watermark:true,reduceMotion:false,contrast:false};
 let prefs={...defaults};
 try{const raw=JSON.parse(localStorage.getItem('foni-display-v1')||'{}');if(raw&&typeof raw==='object'){
  if(['signature','light','dark','forest'].includes(raw.theme))prefs.theme=raw.theme;
  if(['normal','large','extra'].includes(raw.fontSize))prefs.fontSize=raw.fontSize;
  for(const k of ['watermark','reduceMotion','contrast'])if(typeof raw[k]==='boolean')prefs[k]=raw[k];
 }}catch{}
 function applyPreferences(){
  const root=document.documentElement;
  root.dataset.theme=prefs.theme;root.dataset.fontSize=prefs.fontSize;
  root.dataset.watermark=prefs.watermark?'on':'off';root.dataset.reduceMotion=prefs.reduceMotion?'on':'off';root.dataset.contrast=prefs.contrast?'high':'normal';
 }
 applyPreferences();
 const settings=document.getElementById('display-settings');
 if(settings){
  const sync=()=>{settings.querySelectorAll('input').forEach(input=>{input.checked=input.type==='radio'?prefs[input.name]===input.value:prefs[input.name]===true})};
  const save=()=>{applyPreferences();try{localStorage.setItem('foni-display-v1',JSON.stringify(prefs));document.getElementById('settings-status').textContent='Preferences saved on this device.'}catch{document.getElementById('settings-status').textContent='Preferences applied for this session only.'}};
  sync();settings.addEventListener('change',event=>{const input=event.target;if(input.type==='radio'&&input.checked)prefs[input.name]=input.value;else if(input.type==='checkbox')prefs[input.name]=input.checked;save()});
  document.getElementById('reset-settings').addEventListener('click',()=>{prefs={...defaults};sync();save()});
  settings.addEventListener('submit',event=>event.preventDefault());
 }
 const film=document.getElementById('collection-film');
 if(film){
  const clips=[
    ['Jisoforaa','Unity & peace','jisoforaa-v2-chocolate'],
    ['FONI Signature Logo Tee','Land of Hope · Launch edition','foni-signature-cream'],
    ['Sita Juwo','Resilience','sita-juwo-v2-cream'],
    ['Faro Kono','The rice field','faro-kono-v2-burgundy'],
    ['ENaa','Motherhood','enaa-black-card'],
    ['Ning Bara','Honouring hard work','ning-bara'],
    ['Tendato','In the stream','tendato-card']
  ];
  const $=id=>document.getElementById(id);
  let index=0,paused=prefs.reduceMotion||matchMedia('(prefers-reduced-motion: reduce)').matches;
  film.removeAttribute('autoplay');film.muted=true;
  const updateToggle=()=>{$('film-toggle').textContent=paused?'▶':'Ⅱ';$('film-toggle').setAttribute('aria-label',paused?'Play collection videos':'Pause collection videos');};
  const dots=clips.map((clip,i)=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-label','View '+clip[0]);b.addEventListener('click',()=>show(i));$('film-dots').append(b);return b;});
  function play(){if(!paused)film.play().catch(()=>{paused=true;updateToggle()});}
  function show(i){
    index=(i+clips.length)%clips.length;const [name,meaning,file]=clips[index];
    $('film-name').textContent=name;$('film-meaning').textContent=meaning;
    film.poster='assets/'+file+'.webp';film.dataset.approved=(file.includes('-v2-')||file.startsWith('foni-signature-'))?'true':'false';film.setAttribute('aria-label','Animated '+name+' collection lookbook');
    film.src='assets/films/'+file+'.mp4';
    dots.forEach((b,j)=>{b.classList.toggle('active',j===index);b.setAttribute('aria-pressed',String(j===index));});
    film.load();play();updateToggle();
  }
  film.addEventListener('ended',()=>{if(!paused)show(index+1)});
  $('film-prev').addEventListener('click',()=>show(index-1));
  $('film-next').addEventListener('click',()=>show(index+1));
  $('film-toggle').addEventListener('click',()=>{paused=!paused;if(paused)film.pause();else if(film.ended)show(index+1);else play();updateToggle();});
  show(0);
 }
 for(const form of document.querySelectorAll('[data-whatsapp-form]')){
  form.addEventListener('submit',event=>{
   event.preventDefault();
   if(!form.reportValidity())return;
   const data=new FormData(form);
   const feedback=form.dataset.whatsappForm==='feedback';
   const message=['Hello FONI!',feedback?'I would like to share feedback.':'I have an enquiry.',data.get('name')?'Name: '+data.get('name'):'',data.get('email')?'Email: '+data.get('email'):'','Topic: '+data.get('topic'),data.get('rating')?'Rating: '+data.get('rating'):'','Message: '+data.get('message')].filter(Boolean).join('\n');
   if(event.submitter?.value==='email' && form.dataset.emailRecipient){
    const subject='FONI enquiry: '+data.get('topic');
    window.location.href='mailto:'+form.dataset.emailRecipient+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(message.replace(/\n/g,'\r\n'));
    return;
   }
   window.open('https://wa.me/220833563418?text='+encodeURIComponent(message),'_blank','noopener,noreferrer');
  });
 }
})();
