// Regra de capas: buscar sempre capa/imagem real do evento na fonte oficial; so usar imagem ilustrativa da categoria quando nao houver capa real.
const $=s=>document.querySelector(s);
const store={
  users:()=>JSON.parse(localStorage.getItem('velora_users')||'[]'),
  saveUsers:u=>localStorage.setItem('velora_users',JSON.stringify(u)),
  session:()=>localStorage.getItem('velora_session'),
  data:(k,d)=>JSON.parse(localStorage.getItem('velora_'+k)||JSON.stringify(d)),
  save:(k,v)=>localStorage.setItem('velora_'+k,JSON.stringify(v))
};

const SB={url:'https://xtxyktsagekwsffzfaef.supabase.co',key:'sb_publishable_3gijS_PsbNFe2Q7iU2_UWQ_lxIERks8'};
const sbToken=()=>localStorage.getItem('velora_sb_token');
async function sbFetch(path,opts={}){const ctl=new AbortController();setTimeout(()=>ctl.abort(),12000);const r=await fetch(SB.url+path,{signal:ctl.signal,...opts,headers:{apikey:SB.key,Authorization:'Bearer '+(sbToken()||SB.key),'Content-Type':'application/json',...(opts.headers||{})}});
 const t=await r.text();let d=null;try{d=JSON.parse(t)}catch(e){} if(!r.ok)throw new Error((d&&(d.msg||d.message||d.error_description))||'Erro de conexão com o Supabase');return d}
let cloudMoments=[];
async function loadCloudMoments(){try{const rows=await sbFetch('/rest/v1/moments?select=*&order=created_at.desc');
 cloudMoments=rows.map(m=>{let cap=m.caption,ov='',st=null;try{const j=JSON.parse(m.caption);if(j&&typeof j==='object'){cap=j.c||'';ov=j.o||'';st=j.s||null}}catch(e){}
 return {id:m.id,user_id:m.user_id,type:m.type,src:m.media_url,caption:cap,overlay:ov,overlayStyle:st,username:m.username,duration:m.duration,at:new Date(m.created_at).getTime()}});
 if(!$('#app').hidden)render(window._view||'discover')}catch(e){}}
async function cloudPublishMoment(media,caption){const u=currentUser();const uid=localStorage.getItem('velora_sb_uid');
 if(!uid||!sbToken())throw new Error('Entre novamente para publicar na nuvem.');
 await sbFetch('/rest/v1/profiles',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({id:uid,username:u.username,name:u.name,city:u.city||null,state:u.state||null})});
 const blob=await (await fetch(media.src)).blob();
 const ext=media.type==='video'?'mp4':'jpg';const path=uid+'/'+Date.now()+'.'+ext;
 const r=await fetch(SB.url+'/storage/v1/object/moments/'+path,{method:'POST',headers:{apikey:SB.key,Authorization:'Bearer '+sbToken(),'Content-Type':blob.type||(media.type==='video'?'video/mp4':'image/jpeg')},body:blob});
 if(!r.ok)throw new Error('Falha no envio do arquivo para a nuvem.');
 const media_url=SB.url+'/storage/v1/object/public/moments/'+path;
 await sbFetch('/rest/v1/moments',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify({user_id:uid,username:u.username,type:media.type,media_url,caption:caption||null,duration:media.duration||null})});
 await loadCloudMoments()}

const MOMENT_EFFECTS={original:'none',racing:'saturate(1.5) contrast(1.15)',noturno:'brightness(.82) contrast(1.2) saturate(1.2)',cromo:'grayscale(.55) contrast(1.25) brightness(1.05)',sunset:'sepia(.45) saturate(1.6) hue-rotate(-12deg)',pb:'grayscale(1) contrast(1.1)'};
async function applyMomentEdit(media,effect,text,rotate){if(media.type!=='image')return media;
 const img=new Image();await new Promise((res,rej)=>{img.onload=res;img.onerror=rej;img.src=media.src});
 const c=document.createElement('canvas');const rot=((rotate%360)+360)%360;
 c.width=rot%180?img.height:img.width;c.height=rot%180?img.width:img.height;
 const x=c.getContext('2d');x.filter=MOMENT_EFFECTS[effect]||'none';
 x.translate(c.width/2,c.height/2);x.rotate(rot*Math.PI/180);x.drawImage(img,-img.width/2,-img.height/2);
 x.setTransform(1,0,0,1,0,0);x.filter='none';
 if(text){x.font='700 '+Math.max(28,c.width*.055)+'px Inter,Arial';x.textAlign='center';
  x.shadowColor='rgba(0,0,0,.85)';x.shadowBlur=14;x.fillStyle='#fff';
  x.fillText(text,c.width/2,c.height-36,c.width-48)}
 return {...media,src:c.toDataURL('image/jpeg',.85)}}
window.deleteMoment=async function(id){if(!confirm('Excluir este Momento?'))return;
 try{await sbFetch('/rest/v1/moments?id=eq.'+id,{method:'DELETE'});await loadCloudMoments();render('momentos')}
 catch(e){alert(e.message)}};
window.editMoment=async function(id,current){const caption=prompt('Editar legenda do Momento:',current||'');if(caption===null)return;
 try{await sbFetch('/rest/v1/moments?id=eq.'+id,{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify({caption})});
 await loadCloudMoments();render('momentos')}catch(e){alert(e.message)}};
function overlayCss(st){if(!st)return '';return 'left:'+st.x+'%;top:'+st.y+'%;right:auto;bottom:auto;transform:translate(-50%,-50%);font-size:'+st.size+'px;font-family:'+st.font+';color:'+st.color+';width:max-content;max-width:92%'}
async function hash(text){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
function currentUser(){return store.users().find(u=>u.username===store.session())}
function syncUser(){const u=currentUser();if(!u)return;const ini=u.name.split(' ').map(x=>x[0]).slice(0,2).join('').toUpperCase();
  const a=$('#side-avatar'),b=$('#top-avatar'),n=$('#side-name'),h=$('#side-handle');
  if(a)a.textContent=ini;if(b)b.textContent=ini;if(n)n.textContent=u.name;if(h)h.textContent='@'+u.username}
function showApp(){const u=currentUser();if(!u)return;syncUser();$('#auth').hidden=true;$('#app').hidden=false;
  $('#hello').textContent='Olá, '+u.name.split(' ')[0];$('#handle').textContent='@'+u.username+(u.city?' · '+u.city+(u.state?'/'+u.state:''):'');render('discover');loadCloudMoments()}
function tab(register){$('#tab-login').classList.toggle('active',!register);$('#tab-register').classList.toggle('active',register);
  $('#form-login').hidden=register;$('#form-register').hidden=!register}
$('#tab-login').onclick=()=>tab(false);$('#tab-register').onclick=()=>tab(true);
$('#google').onclick=()=>{$('#google-hint').textContent='O login com Google entra na fase do Supabase, com Client ID e domínio autorizados. Por enquanto, use e-mail e senha.'};
$('#form-register').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);
  const user={name:f.get('name').trim(),username:f.get('username').trim().toLowerCase(),email:f.get('email').trim().toLowerCase(),
    city:f.get('city').trim(),state:f.get('state').trim().toUpperCase()};
  try{const d=await sbFetch('/auth/v1/signup',{method:'POST',body:JSON.stringify({email:user.email,password:f.get('password')})});
   if(!d.access_token){$('#register-error').textContent='Conta criada. Confirme o e-mail para entrar.';return}
   localStorage.setItem('velora_sb_token',d.access_token);localStorage.setItem('velora_sb_uid',d.user.id);
   await sbFetch('/rest/v1/profiles',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify({id:d.user.id,username:user.username,name:user.name,city:user.city,state:user.state})});
   const users=store.users().filter(x=>x.username!==user.username);users.push(user);store.saveUsers(users);
   localStorage.setItem('velora_session',user.username);showApp()}
  catch(err){$('#register-error').textContent=err.message}};
document.querySelector('#form-login .primary').addEventListener('click',e=>{e.preventDefault();$('#form-login').requestSubmit()});
$('#form-login').onsubmit=async e=>{e.preventDefault();const btn=e.target.querySelector('.primary');btn.textContent='Entrando...';btn.disabled=true;const f=new FormData(e.target);const id=f.get('identifier').trim().toLowerCase();
  try{let email=id;
   if(!id.includes('@')){const rows=await sbFetch('/rest/v1/profiles?username=eq.'+encodeURIComponent(id)+'&select=*');
    if(!rows.length)throw new Error('Usuário não encontrado. Use seu e-mail.');
    const local=store.users().find(x=>x.username===id);if(local)email=local.email;else throw new Error('Entre com seu e-mail nesta primeira vez neste aparelho.')}
   const d=await sbFetch('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email,password:f.get('password')})});
   localStorage.setItem('velora_sb_token',d.access_token);localStorage.setItem('velora_sb_uid',d.user.id);
   let prof=[];try{prof=await sbFetch('/rest/v1/profiles?id=eq.'+d.user.id+'&select=*')}catch(e){}
   const p=prof[0]||{username:email.split('@')[0],name:email.split('@')[0]};
   const user={name:p.name,username:p.username,email,city:p.city||'',state:p.state||''};
   const users=store.users().filter(x=>x.username!==user.username);users.push(user);store.saveUsers(users);
   localStorage.setItem('velora_session',user.username);showApp()}
  catch(err){btn.textContent='Entrar na VELORA';btn.disabled=false;$('#login-error').textContent=err.message.includes('Invalid login')?'E-mail ou senha incorretos. Confira e tente de novo.':err.message}};
$('#logout').onclick=()=>{localStorage.removeItem('velora_session');localStorage.removeItem('velora_sb_token');localStorage.removeItem('velora_sb_uid');location.reload()};

const views={
 discover:{label:'Discover',html:()=>`<h2 class="section-title">Discover</h2><div class="grid">
   ${card('Eventos reais','Calendário brasileiro atualizado a partir de fontes verificáveis, com rota automática.','eventos')}
   ${card('Minha Garagem','Cadastre seu carro ou moto, monte o banco de imagens e gere seu QR Code.','garagem')}
   ${card('Velora Live','Lives de eventos do Brasil e dos EUA, só transmissões oficiais.','lives')}
   ${card('Comunidade','Publique, encontre clubes e conheça outros entusiastas.','comunidade')}
   ${card('Marketplace','Veículos, peças e acessórios anunciados pela comunidade.','marketplace')}</div>`},
 eventos:{label:'Eventos',html:()=>`<h2 class="section-title">Eventos</h2><div class="grid">
   ${['Nitro Fest 2027','FuelTech & Chimarrão','FT Show 2027'].map(n=>`<article class="card"><h3>${n}</h3><p>Evento real confirmado nas fontes da VELORA. Detalhes, data e rota são atualizados na rotina diária de verificação.</p></article>`).join('')}
   </div><p class="hint">Fontes verificadas diariamente. Evento incompleto fica aguardando validação, nunca é publicado como confirmado.</p>`},
 garagem:{label:'Minha Garagem',html:()=>{const cars=store.data('vehicles',[]);
   return `<h2 class="section-title">Minha Garagem</h2>
   <form class="card inline-form" id="car-form"><h3>Adicionar veículo</h3>
   <label>Nome do veículo<input name="name" required placeholder="Ex.: Meu projeto"></label>
   <div class="row"><label>Marca<input name="brand" placeholder="Marca"></label><label>Ano<input name="year" inputmode="numeric" placeholder="2026"></label></div>
   <button class="primary">Salvar na garagem</button></form>
   ${cars.length?`<div class="grid">${cars.map(c=>`<article class="card"><h3>${esc(c.name)}</h3><p>Dono: Você · ${esc(c.brand)} ${esc(c.year)}</p>
<div class="spec-row"><div><span>CV</span><br><b style="color:#7CFC00">${(c.mods||'').match(/Potência: ([^·]+)/)?.[1]||'—'}</b></div>
<div><span>KGFM</span><br><b>${(c.mods||'').match(/Torque: ([^·]+)/)?.[1]||'—'}</b></div>
<div><span>MODIFICAÇÕES</span><br><b style="color:#ff3b32">${c.mods?c.mods.split('·').length:0}</b></div></div>
${c.mods?`<div class="dyno"><h4> LISTA DE MODIFICAÇÕES</h4><div class="mods-grid">${c.mods.split('·').map(m=>`<div>● ${esc(m.trim())}</div>`).join('')}</div></div>`:''}</article>`).join('')}</div>`
   :empty('Sua garagem está vazia','Cadastre seu primeiro carro ou moto para começar seu banco de imagens e QR Code.')}</div>`}},
 lives:{label:'Velora Live',html:()=>`<h2 class="section-title">Lives de eventos</h2>
   <div class="tabs"><button class="active">Brasil</button><button>EUA</button></div>
   ${empty('Nenhuma transmissão oficial no momento','Encontros, corridas, drift e arrancada aparecem aqui quando houver transmissão oficial verificável.')}`},
 comunidade:{label:'Comunidade',html:()=>{const posts=store.data('posts',[]);
   return `<h2 class="section-title">Comunidade</h2>
   <form class="card inline-form" id="post-form"><h3>Primeira publicação</h3>
   <label>O que está acontecendo na sua garagem?<input name="text" required placeholder="Conte para a comunidade"></label>
   <button class="primary">Publicar</button></form>
   ${posts.length?posts.map(p=>`<article class="card"><p>${esc(p.text)}</p><small>@${esc(p.username)}</small></article>`).join('')
   :empty('Nenhuma publicação ainda','A comunidade começa com você. Faça a primeira publicação.')}`}},
 marketplace:{label:'Marketplace',html:()=>empty('Nenhum anúncio ainda','Veículos, peças e acessórios da comunidade aparecerão aqui.')}
};
function esc(s){return String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function card(t,p,v){return `<article class="card"><h3>${t}</h3><p>${p}</p><button class="ghost" onclick="render('${v}')">Abrir</button></article>`}
function empty(t,p){return `<div class="card empty"><img src="brand/velora.svg" alt=""><h3>${t}</h3><p>${p}</p></div>`}
window.render=function(name){$('#view').innerHTML=views[name].html();
  document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('active',b.dataset.view===name));
  const car=$('#car-form');if(car)car.onsubmit=e=>{e.preventDefault();const f=new FormData(car);const cars=store.data('vehicles',[]);
    const file=f.get('photo');const save=async photo=>{const spec=[['Motor','motor'],['Potência','hp'],['Torque','torque'],['Câmbio','cambio'],['Rodas','rodas'],['Pneus','pneus'],['Suspensão','suspensao'],['Freios','freios'],['Volante','volante'],['Bancos e cintos','bancos'],['Escape','escape'],['Turbo/preparação','turbo'],['Outras modificações','mods']].filter(x=>f.get(x[1])).map(x=>x[0]+': '+f.get(x[1])).join(' · ');const v={name:f.get('name'),brand:f.get('brand'),year:f.get('year'),photo:Array.isArray(photo)?photo[0]:photo,photos:Array.isArray(photo)?photo:[photo].filter(Boolean),mods:spec,price:f.get('price')};cars.push(v);store.save('vehicles',cars);try{const uid=localStorage.getItem('velora_sb_uid');if(uid&&sbToken())await sbFetch('/rest/v1/vehicles',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify({user_id:uid,username:currentUser().username,name:v.name,brand:v.brand,year:v.year,photo_url:v.photo&&v.photo.length<900000?v.photo:null,mods:v.mods||null,price:v.price||null})})}catch(e){}render('garagem')};
    const files=f.getAll('photo').filter(x=>x&&x.size);if(files.length){Promise.all(files.map(x=>new Promise(res=>{const r=new FileReader();r.onload=()=>res(r.result);r.readAsDataURL(x)}))).then(save)}else save('')};
  const moment=$('#moment-form');if(moment)moment.onsubmit=e=>{e.preventDefault();const f=new FormData(moment);const m=store.data('momentos',[]);
    m.unshift({text:f.get('text'),username:currentUser().username});store.save('momentos',m);render('momentos')};
  const ad=$('#ad-form');if(ad)ad.onsubmit=e=>{e.preventDefault();const f=new FormData(ad);const ads=store.data('ads',[]);
    ads.unshift({title:f.get('title'),price:f.get('price'),username:currentUser().username});store.save('ads',ads);render('marketplace')};
  const mf=$('#moment-form');
  if(mf){const input=mf.querySelector('[name=media]'),prev=$('#moment-preview'),msg=$('#moment-msg');let media=null;
   input.onchange=()=>{const f=input.files[0];media=null;prev.innerHTML='';if(!f)return;
    if(f.size>15*1024*1024){msg.textContent='Arquivo grande demais para esta fase (máx. 15 MB).';return}
    const url=URL.createObjectURL(f);
    if(f.type.startsWith('video/')){const v=document.createElement('video');v.src=url;v.controls=true;v.playsInline=true;
     v.style.cssText='width:100%;max-height:420px;border-radius:16px';prev.appendChild(v);
     v.onloadedmetadata=()=>{if(v.duration>60){msg.textContent='Vídeo com mais de 60 segundos: escolha um trecho mais curto.';media=null}
      else{msg.textContent='Vídeo de '+Math.round(v.duration)+'s pronto para publicar.';
       const r=new FileReader();r.onload=()=>media={type:'video',src:r.result,duration:v.duration};r.readAsDataURL(f)}}}
    else{const img=new Image();img.onload=()=>{const c=document.createElement('canvas');
      const sc=Math.min(1,1080/Math.max(img.width,img.height));c.width=img.width*sc;c.height=img.height*sc;
      c.getContext('2d').drawImage(img,0,0,c.width,c.height);
      const src=c.toDataURL('image/jpeg',.82);media={type:'image',src};
      prev.innerHTML='<img src="'+src+'" style="width:100%;max-height:420px;object-fit:cover;border-radius:16px">';
      msg.textContent='Foto pronta para publicar.'};img.src=url}};
   let effect='original',rotate=0;
   const fx=$('#moment-effects');
   if(fx)fx.querySelectorAll('[data-effect]').forEach(b=>b.onclick=()=>{effect=b.dataset.effect;
     fx.querySelectorAll('[data-effect]').forEach(x=>x.classList.toggle('active',x===b));
     const el=prev.querySelector('img,video');if(el)el.style.filter=MOMENT_EFFECTS[effect]});
   const rb=$('#moment-rotate');if(rb)rb.onclick=()=>{rotate=(rotate+90)%360;
     const el=prev.querySelector('img,video');if(el)el.style.transform='rotate('+rotate+'deg)'};
   const ov={x:50,y:78,size:28,font:'Inter,Arial',color:'#ffffff'};
   const ovInput=$('#overlay-text');
   function drawOverlay(){let t=prev.querySelector('.overlay-drag');
     if(!ovInput.value.trim()){if(t)t.remove();return}
     if(!t){t=document.createElement('div');t.className='overlay-drag';prev.style.position='relative';prev.appendChild(t);
      t.onpointerdown=e=>{e.preventDefault();t.setPointerCapture(e.pointerId);
       const move=ev=>{const r=prev.getBoundingClientRect();
        ov.x=Math.min(95,Math.max(5,(ev.clientX-r.left)/r.width*100));
        ov.y=Math.min(95,Math.max(5,(ev.clientY-r.top)/r.height*100));drawOverlay()};
       t.onpointermove=move;t.onpointerup=()=>t.onpointermove=null}}
     t.textContent=ovInput.value;t.style.cssText='left:'+ov.x+'%;top:'+ov.y+'%;font-size:'+ov.size+'px;font-family:'+ov.font+';color:'+ov.color}
   if(ovInput){ovInput.oninput=drawOverlay;
    $('#overlay-size').oninput=e=>{ov.size=+e.target.value;drawOverlay()};
    $('#overlay-font').onchange=e=>{ov.font=e.target.value;drawOverlay()};
    $('#overlay-colors').querySelectorAll('button').forEach(b=>b.onclick=()=>{ov.color=b.dataset.color;
     $('#overlay-colors').querySelectorAll('button').forEach(x=>x.classList.toggle('active',x===b));drawOverlay()});
    $('#overlay-emojis').querySelectorAll('button').forEach(b=>b.onclick=()=>{ovInput.value+=b.textContent;drawOverlay()})}
   mf.onsubmit=async e=>{e.preventDefault();if(!media){msg.textContent='Escolha uma foto ou vídeo de até 60 segundos.';return}
    msg.textContent='Publicando na nuvem...';
    try{const f=new FormData(mf);const edited=await applyMomentEdit(media,effect,'',rotate);
     await cloudPublishMoment(edited,JSON.stringify({o:(f.get('overlay')||'').trim(),c:f.get('caption')||'',s:ov}));render('momentos')}
    catch(err){msg.textContent=err.message}}};
  const live=$('#live-form');if(live)live.onsubmit=e=>{e.preventDefault();const f=new FormData(live);const l=store.data('lives',[]);
    l.unshift({title:f.get('title'),url:f.get('url')});store.save('lives',l);render('lives')};
  const ev=$('#event-form');if(ev)ev.onsubmit=e=>{e.preventDefault();const f=new FormData(ev);const l=store.data('myevents',[]);
    l.unshift({name:f.get('name'),city:f.get('city'),state:f.get('state'),date:f.get('date')});store.save('myevents',l);render('organizador')};
  const prof=$('#edit-profile');if(prof)prof.onsubmit=async e=>{e.preventDefault();const f=new FormData(prof);const users=store.users();
    const i=users.findIndex(x=>x.username===store.session());
    Object.assign(users[i],{name:f.get('name'),city:f.get('city'),state:f.get('state').toUpperCase(),bio:f.get('bio'),sponsors:f.get('sponsors'),interests:f.get('interests')});
    store.saveUsers(users);try{const uid=localStorage.getItem('velora_sb_uid');if(uid&&sbToken())await sbFetch('/rest/v1/profiles?id=eq.'+uid,{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify({name:f.get('name'),city:f.get('city'),state:f.get('state').toUpperCase()})})}catch(err){}syncUser();render('perfil')};
  const post=$('#post-form');if(post)post.onsubmit=e=>{e.preventDefault();const f=new FormData(post);const posts=store.data('posts',[]);
    posts.unshift({text:f.get('text'),username:currentUser().username});store.save('posts',posts);render('comunidade')}};

// Áreas completas da VELORA (base original)
Object.assign(views,{
 momentos:{label:'Momentos',html:()=>{const m=store.data('momentos',[]);return `<h2 class="section-title">Momentos</h2>
  <form class="card inline-form moments-publish" id="moment-form"><h3> Novo Momento</h3><p class="hint">Toque para escolher foto ou vídeo, monte do seu jeito e publique para a comunidade por 24 horas.</p><label>Legenda<input name="text" required placeholder="O momento da sua máquina"></label>
  <button class="primary">Publicar por 24 horas</button></form>
  ${m.length?`<div class="grid">${m.map(x=>`<article class="card"><h3>@${esc(x.username)}</h3><p>${esc(x.text)}</p></article>`).join('')}</div>`:empty('Nenhum Momento ainda','Publique o primeiro momento da sua garagem, do seu jeito, sem copiar ninguém.')}`}},
 explorar:{label:'Explorar Veículos',html:()=>{const cars=store.data('vehicles',[]);return `<h2 class="section-title">Explorar Veículos</h2>
  ${cars.length?`<div class="grid">${cars.map(c=>vehicleCard(c)).join('')}</div>`:empty('Nenhum veículo publicado','Os veículos da comunidade aparecem aqui quando forem cadastrados.')}`}},
 mapa:{label:'Mapa Automotivo',html:()=>`<h2 class="section-title">Mapa Automotivo</h2><div class="grid">
  ${card('Eventos no mapa','Veja os eventos reais e trace a rota automática até eles.','eventos')}
  <article class="card"><h3>Traçar rota</h3><p>Abre a rota no aplicativo de mapas do seu aparelho.</p>
  <button class="ghost" onclick="window.open('https://www.google.com/maps/search/eventos+automotivos','_blank')">Abrir no Google Maps</button>
  <button class="ghost" onclick="window.open('https://waze.com/ul?q=eventos%20automotivos','_blank')">Abrir no Waze</button></article></div>`},
 perfil:{label:'Perfil',html:()=>{const u=currentUser();const cars=store.data('vehicles',[]);return `<h2 class="section-title">${esc(u.name)}</h2>
  <div class="grid"><article class="card"><h3>@${esc(u.username)}</h3><p>${esc(u.city||'')}${u.state?'/'+esc(u.state):''}</p><p>${cars.length} veículo(s) na garagem</p></article>
  ${card('Banco de imagens','As fotos de cada carro ficam na ficha do veículo, na sua garagem.','garagem')}</div>`}},
 notificacoes:{label:'Notificações',html:()=>empty('Sem notificações','Avisos de eventos, lives e da comunidade aparecem aqui. Push real entra com o backend ligado.')},
 mensagens:{label:'Mensagens',html:()=>empty('Sem conversas ainda','As conversas com outros entusiastas aparecem aqui quando o cadastro multiusuário estiver ligado.')},
 configuracoes:{label:'Configurações',html:()=>`<h2 class="section-title">Configurações</h2><div class="grid">
  <article class="card"><h3>Conta</h3><p>Nesta fase, sua conta fica salva neste navegador. Com o Supabase, ela passa a valer em qualquer aparelho.</p></article>
  <article class="card"><h3>Dados</h3><p>Apague os dados locais desta fase quando quiser recomeçar.</p>
  <button class="ghost" onclick="Object.keys(localStorage).filter(k=>k.startsWith('velora_')).forEach(k=>localStorage.removeItem(k));location.reload()">Apagar dados locais</button></article>
  <article class="card"><h3>Integrações</h3><p>Google, Supabase, LiveKit e push estão documentados no README do repositório, aguardando credenciais.</p></article></div>`}
});
function vehicleCard(c){const n=c.name.replace(/'/g,'');
 return `<article class="card" onclick="openVehicle('${n}')" style="cursor:pointer;padding:0;overflow:hidden">
 ${c.photo?`<div style="position:relative"><img class="vehicle-photo" id="carimg-${n}" src="${(c.photos&&c.photos[0])||c.photo}" alt="${esc(c.name)}" style="border-radius:0">
 <span class="stage-badge">VELORA</span>
 ${(c.photos&&c.photos.length>1)?`<button class="ghost" style="position:absolute;left:10px;top:45%;width:auto;padding:6px 12px;border-radius:99px;background:rgba(0,0,0,.65)" onclick="event.stopPropagation();carSlide('${n}',-1)">‹</button>
 <button class="ghost" style="position:absolute;right:10px;top:45%;width:auto;padding:6px 12px;border-radius:99px;background:rgba(0,0,0,.65)" onclick="event.stopPropagation();carSlide('${n}',1)">›</button>
 <span style="position:absolute;bottom:10px;right:12px;background:rgba(0,0,0,.65);padding:3px 10px;border-radius:99px;font-size:.8rem"> ${c.photos.length}</span>`:''}
 <button class="ghost" style="position:absolute;top:12px;left:12px;width:auto;padding:6px 12px;border-radius:99px;background:rgba(0,0,0,.65)" onclick="event.stopPropagation();vehicleMenu('${n}')">•••</button></div>`:''}
 <div style="padding:20px"><div style="display:flex;justify-content:space-between;align-items:center"><h3>${esc(c.name)}</h3><button class="ghost" style="width:auto;padding:6px 14px;border-radius:99px" onclick="event.stopPropagation();vehicleMenu('${n}')">•••</button></div><p style="color:#9aa3ae">Dono: Você · ${esc(c.brand||'')} ${esc(c.year||'')}</p>
 <div class="spec-row"><div><span>CV</span><br><b style="color:#7CFC00">${(c.mods||'').match(/Potência: ([^·]+)/)?.[1]||'—'}</b></div>
 <div><span>KGFM</span><br><b>${(c.mods||'').match(/Torque: ([^·]+)/)?.[1]||'—'}</b></div>
 <div><span>MODS</span><br><b style="color:#ff3b32">${c.mods?c.mods.split('·').length:0}</b></div></div>
 <div style="display:flex;gap:22px;align-items:center;border-top:1px solid #232d39;padding-top:14px">
 <button class="ghost" style="width:auto;border:0;background:none" onclick="event.stopPropagation();likeVehicle('${n}',this)">♥ <span id="likes-${n}">0</span></button>
 <button class="ghost" style="width:auto;border:0;background:none" onclick="event.stopPropagation();openVehicle('${n}')">💬 <span id="comments-${n}">0</span></button>
 <button class="ghost" style="width:auto;border:0;background:none;margin-left:auto" onclick="event.stopPropagation();navigator.share?navigator.share({url:location.origin+'/?carro=${encodeURIComponent(c.name)}'}):navigator.clipboard.writeText(location.origin+'/?carro=${encodeURIComponent(c.name)}')">↗ Compartilhar</button>
 </div></div></article>`}
window.vehicleMenu=n=>{const c=store.data('vehicles',[]).find(x=>x.name===n);if(!c)return;
 const el=document.createElement('div');el.id='vehicle-menu';
 el.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.7);z-index:1000;display:grid;place-items:center;padding:20px';
 el.innerHTML=`<div class="card" style="max-width:360px;width:100%"><h3>${esc(c.name)}</h3>
 <p><button class="ghost" style="width:100%" onclick="document.getElementById('vehicle-menu').remove();editVehicle('${n}')">Editar</button></p>
 <p><button class="ghost" style="width:100%" onclick="document.getElementById('vehicle-menu').remove();deleteVehicle('${n}')">Excluir</button></p>
 <p><button class="ghost" style="width:100%" onclick="setQrTarget('${n}','carro')">QR → Veículo</button></p>
 <p><button class="ghost" style="width:100%" onclick="setQrTarget('${n}','perfil')">QR → Perfil</button></p>
 <p><button class="primary" onclick="downloadQr('${n}')"> Baixar cartão QR</button></p>
 <p><button class="ghost" style="width:100%" onclick="document.getElementById('vehicle-menu').remove()">Fechar</button></p></div>`;
 document.body.appendChild(el);loadVehicleComments(name)};
views.garagem.html=()=>{const cars=store.data('vehicles',[]);return `<h2 class="section-title">Minha Garagem</h2>
 <form class="card inline-form" id="car-form"><h3>Adicionar veículo</h3>
 <label>Nome do veículo<input name="name" required placeholder="Ex.: Meu projeto"></label>
 <div class="row"><label>Marca<input name="brand" placeholder="Marca"></label><label>Ano<input name="year" inputmode="numeric" placeholder="2026"></label></div>
 <label>Fotos do veículo (pode escolher várias)<input name="photo" type="file" accept="image/*" multiple></label>
 <button class="primary">Salvar na garagem</button></form>
 ${cars.length?`<div class="grid">${cars.map(c=>vehicleCard(c)).join('')}</div>`:empty('Sua garagem está vazia','Cadastre seu primeiro carro ou moto para começar seu banco de imagens e QR Code.')}`};
views.marketplace.html=()=>{const ads=store.data('ads',[]);return `<h2 class="section-title">Marketplace</h2>
 <form class="card inline-form" id="ad-form"><h3>Anunciar</h3>
 <label>Título<input name="title" required placeholder="Veículo, peça ou acessório"></label>
 <label>Preço (R$)<input name="price" inputmode="decimal" placeholder="0,00"></label>
 <button class="primary">Publicar anúncio</button></form>
 ${ads.length?`<div class="grid">${ads.map(a=>`<article class="card"><h3>${esc(a.title)}</h3><p>R$ ${esc(a.price||'a combinar')}</p><small>@${esc(a.username)}</small></article>`).join('')}</div>`:empty('Nenhum anúncio ainda','Seja o primeiro a anunciar para a comunidade.')}`};
const _render=window.render;
// ===== Plataforma completa no padrão aprovado =====

const YT_KEY='AIzaSyDbUuMLK9AHVwwalniS0rtPfpmDVArpreY';
async function ytLives(){const c=JSON.parse(localStorage.getItem('velora-yt')||'null');
 if(c&&Date.now()-c.t<1800000)return c.items;
 const qs=['drift ao vivo','arrancada ao vivo','JDM live','drag racing live','car meet live'];
 let items=[];
 for(const q of qs){try{const r=await fetch(`https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&eventType=live&maxResults=5&q=${encodeURIComponent(q)}&key=${YT_KEY}`);
  const d=await r.json();(d.items||[]).forEach(i=>items.push({title:i.snippet.title,channel:i.snippet.channelTitle,img:i.snippet.thumbnails.medium.url,url:'https://www.youtube.com/watch?v='+i.id.videoId}))}catch(e){}}
 items=[...new Map(items.map(i=>[i.url,i])).values()];
 localStorage.setItem('velora-yt',JSON.stringify({t:Date.now(),items}));return items}
function loadYtLives(){const el=document.getElementById('yt-lives');if(!el)return;
 ytLives().then(items=>{el.innerHTML=items.length?items.map(i=>`<article class="card" style="padding:0;overflow:hidden"><img src="${i.img}" style="width:100%;aspect-ratio:16/9;object-fit:cover"><div style="padding:16px"><span class="pill active">● AO VIVO</span><h3>${esc(i.title)}</h3><p>${esc(i.channel)}</p><button class="primary" onclick="window.open('${i.url}','_blank')">Assistir live</button></div></article>`).join(''):'<p style="color:#9aa3ae">Nenhuma live automotiva ao vivo neste momento. A busca é automática e atualiza a cada 30 minutos.</p>'})}

const EVENTS=[{name:'Drift SC — Primeiro do Ano',cat:'Drift',date:'16 JAN · SÁB',place:'Balneário Camboriú/SC · Speedway Music Park',price:'Consulte o organizador',img:'https://images.unsplash.com/photo-1542362567-b07e54358753?q=80&w=1200&auto=format&fit=crop',url:'https://www.instagram.com/reel/DhSy0blOzuG/'},
{name:'ACE 2027 — Drift + Carona Radical',cat:'Drift',date:'23 JAN · SÁB',place:'Curitiba/PR · Parque Barigui',price:'Consulte o organizador',img:'https://images.unsplash.com/photo-1502877338535-766e1452684a?q=80&w=1200&auto=format&fit=crop',url:'https://www.instagram.com/p/DhTjne6ycpX/'},
{name:'Send It Saturday Drift Fest',cat:'Drift',date:'09 JAN · SÁB',place:'Brooksville/FL · Lead Foot City',price:'Consulte o organizador',img:'https://cdn2.happeningnext.com/thumbs/thumb6b2c7fecc757c.jpg',url:'https://www.hemmings.com/calendar'},
{name:'Floor It Friday — Arrancada + Drift',cat:'Arrancada',date:'15 JAN · SEX',place:'Brooksville/FL · Lead Foot City',price:'Consulte o organizador',img:'https://images.unsplash.com/photo-1503376780353-7e6692767b70?q=80&w=1200&auto=format&fit=crop',url:'https://www.facebook.com/LeadFootCity/posts/pfbid037LWfZ5kAi3mRzppkRkeruddfY2wpYXWymXbJpSngAPppNamujg5CJxBr8TrfL1fBl'},
{name:'US Street Nationals — Arrancada',cat:'Arrancada',date:'21 JAN · QUI',place:'Bradenton/FL · Bradenton Motorsports Park',price:'Live oficial FloRacing',img:'https://cdn.happeningnext.com/events7/banners/ddd9186894498457b770e1c0d3cafa69b8e37b672f3b83be72a38a50dff878ad-rimg-w1200-h527-dcb80808-gmir?v=1798475253',url:'https://happeningnext.com/event/the-23rd-annual-us-street-nationals-presented-by-mandampm-transmission-eid3a0eg94fmp'},
{name:'Import Face-Off Houston — JDM + Drift + Arrancada',cat:'JDM',date:'24 JAN · DOM',place:'Houston/TX · Houston Motorsports Park',price:'Consulte o organizador',img:'https://tickets.thefoat.com/images/tb/banners/event_banner_1795021222dacbab1667c.png',url:'https://tickets.thefoat.com/ImportFaceOff/Info+%26+Tickets+Houston%2C+TX+IFO+2027/tickets/id-SpnN7rxqim0z/'},
{name:'Lead Foot Street Fest — JDM Shibuya Square',cat:'JDM',date:'23 JAN · SÁB',place:'Brooksville/FL · Lead Foot City',price:'Consulte o organizador',img:'https://images.unsplash.com/photo-1502877338535-766e1452684a?q=80&w=1200&auto=format&fit=crop',url:'https://www.hemmings.com/calendar'}];
const EVENTS_OLD=[
 {name:'Nitro Fest 2027 — Piracicaba (Etapa 1)',cat:'Festivais',date:'16 JAN · SÁB',place:'Piracicaba/SP · Autódromo de Piracicaba (ECPA)',price:'Gratuito',img:'https://blog.megapass.com.br/wp-content/uploads/2026/12/nitro-fest-2027-piracicaba.avif'},
 {name:'FuelTech & Chimarrão — edição de janeiro',cat:'Encontros',date:'17 JAN · DOM',place:'Porto Alegre/RS · Sede FuelTech',price:'Consulte o organizador',img:'https://images.unsplash.com/photo-1503376780353-7e6692767b70?q=80&w=1200&auto=format&fit=crop'},
 {name:'FT Show 2027 — Autódromo FuelTech Velopark',cat:'Festivais',date:'23 JAN · SÁB',place:'Nova Santa Rita/RS · Autódromo FuelTech Velopark',price:'Consulte o organizador',img:'https://autodromofueltech.com.br/wp-content/uploads/2026/11/ftshow27-logo-caravana-ft-show-2027.png'}];
EVENTS.push(...EVENTS_OLD);
const pills=a=>`<div class="pills">${a.map((x,i)=>`<button class="pill ${i==0?'active':''}" onclick="this.parentNode.querySelectorAll('.pill').forEach(p=>p.classList.remove('active'));this.classList.add('active')">${x}</button>`).join('')}</div>`;
const initials=n=>n.split(' ').map(x=>x[0]).slice(0,2).join('').toUpperCase();
const route=q=>`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(q)}`;
const waze=q=>`https://waze.com/ul?q=${encodeURIComponent(q)}&navigate=yes`;
function eventCard(e){return `<article class="card" style="padding:0;overflow:hidden"><div class="event-img" style="background-image:url('${e.img}')">
 <span class="pill active" style="position:absolute;top:14px;left:14px">${e.cat.toUpperCase()}</span>
 <div class="date-badge"><b>${e.date.split(' ')[0]}</b>${e.date.slice(3)}</div></div><div style="padding:20px">
 <h3>${e.name}</h3><p> ${e.place}</p><p>${e.price} · 0 confirmados · 0 interessados</p>
 <button class="primary" onclick="window.open('${route(e.place)}','_blank')">Traçar rota</button>
 <button class="ghost" onclick="window.open('${waze(e.place)}','_blank')">Waze</button>${e.url?`<button class="primary" onclick="window.open('${e.url}','_blank')">● Ver evento / Live</button>`:''}</div></article>`}
Object.assign(views,{
 discover:{label:'◎ Discover',html:()=>{const cars=store.data('vehicles',[]);return `
  <h3>◉ Momentos <small style="color:#8b949e">· 24h na estrada</small> <a href="#" onclick="render('momentos');return false" style="float:right;background:#e10600;color:#fff;text-decoration:none;padding:10px 18px;border-radius:99px;font-size:.9rem;font-weight:800;box-shadow:0 10px 24px rgba(225,6,0,.35)">＋ Publicar momento</a></h3>
  ${momentStrip()}
  <section class="hero-card"><h2>Mais que máquinas.<br>Uma comunidade em movimento.</h2>
  <p>Sua garagem. Sua comunidade. Sua estrada. Eventos, veículos, clubes e transmissões ao vivo de quem vive o universo automotivo.</p>
  <div class="pills"><button class="pill active" onclick="render('garagem')">+ Adicionar meu veículo</button>
  <button class="pill" onclick="render('lives')">Velora Live</button><button class="pill" onclick="render('eventos')">Ver eventos</button></div>
  <p><b style="color:#ff3b32">3</b> eventos no calendário &nbsp; <b style="color:#ff3b32">0</b> lives agora &nbsp; <b style="color:#ff3b32">${cars.length}</b> veículos na plataforma &nbsp; <b style="color:#ff3b32">0</b> clubes</p></section>`}},
 garagem:{label:' Garagem',html:()=>{const cars=store.data('vehicles',[]);return `<h2 class="section-title">Minha Garagem</h2>
  <div class="garage-profile"><div style="display:flex;gap:22px"><div style="width:120px;height:120px;border-radius:50%;background:linear-gradient(135deg,#e10600,#111);display:grid;place-items:center;font-size:3rem;font-weight:900;flex:none">${esc((currentUser().name||currentUser().username||'V')[0].toUpperCase())}</div><div><h3 style="font-size:2rem;margin:0">${esc(currentUser().name||currentUser().username||'Piloto VELORA')}</h3>
<p style="color:#9aa3ae">@${esc(currentUser().username||'')} · ${esc(currentUser().city||'')} ${esc(currentUser().state||'')}</p><p>${esc(currentUser().bio||'Construindo projetos e vivendo o universo automotivo na VELORA.')}</p>
<div class="garage-stats"><div><b>${cars.length}</b><span>VEÍCULOS</span></div><div><b>0</b><span>EVENTOS</span></div><div><b>0</b><span>KM PERCORRIDOS</span></div></div></div></div>
<div style="text-align:center"><img src="https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(location.origin+'/?perfil='+(currentUser().username||''))}" width="150" style="background:#fff;padding:8px;border-radius:14px">
<p><button class="ghost" onclick="window.open('${location.origin}/?perfil=${currentUser().username||''}','_blank')">Compartilhar perfil</button></p><p><a class="ghost" download="velora-qr-perfil.png" href="https://api.qrserver.com/v1/create-qr-code/?size=600x600&data=${encodeURIComponent(location.origin+'/?perfil='+(currentUser().username||''))}"> Baixar QR</a></p></div></div>
${pills(['Meus Carros','Estatísticas & Histórico','Galeria'])}<div style="display:flex;justify-content:space-between;align-items:center"><h3 style="font-size:1.6rem">COLEÇÃO DA GARAGEM</h3><button class="primary" onclick="const f=document.getElementById('car-form');f.hidden=!f.hidden;if(!f.hidden)f.scrollIntoView({behavior:'smooth'})" style="padding:9px 16px;font-size:.9rem;width:auto;flex:none">+ Adicionar Carro</button></div>
  <form class="card inline-form" id="car-form" hidden><h3>Adicionar veículo</h3>
  <label>Nome do veículo<input name="name" required placeholder="Ex.: Meu projeto"></label>
  <div class="row"><label>Marca<input name="brand" placeholder="Marca"></label><label>Ano<input name="year" placeholder="2026"></label></div>
  <h4> Ficha técnica e modificações</h4>
  <div class="row"><label>Motor<input name="motor" placeholder="Ex.: K20 turbo"></label><label>Potência (cv/hp)<input name="hp" placeholder="Ex.: 320 cv"></label></div>
  <div class="row"><label>Torque<input name="torque" placeholder="Ex.: 38 kgfm"></label><label>Câmbio<input name="cambio" placeholder="Manual 6 marchas"></label></div>
  <div class="row"><label>Rodas<input name="rodas" placeholder="Ex.: Volk TE37 18x9"></label><label>Pneus<input name="pneus" placeholder="Ex.: 245/40 R18 semi-slick"></label></div>
  <div class="row"><label>Suspensão<input name="suspensao" placeholder="Coilover / a ar / fixa"></label><label>Freios<input name="freios" placeholder="Ex.: Brembo 4 pistões"></label></div>
  <div class="row"><label>Volante<input name="volante" placeholder="Ex.: OMP / Momo"></label><label>Bancos e cintos<input name="bancos" placeholder="Concha + cinto 4 pontos"></label></div>
  <div class="row"><label>Escape<input name="escape" placeholder="Inox 3 polegadas"></label><label>Turbo / preparação<input name="turbo" placeholder="Turbina, intercooler, mapa"></label></div>
  <label>Outras modificações<textarea name="mods" placeholder="Som, aerodinâmica, interior, pintura, tudo do projeto..."></textarea></label>
  <label>Preço de venda (se estiver à venda)<input name="price" placeholder="Ex.: R$ 85.000"></label>
  <label>Fotos do veículo (pode escolher várias)<input name="photo" type="file" accept="image/*" multiple></label>
  <button class="primary">+ Adicionar veículo</button></form>
  ${cars.length?`<div class="grid">${cars.map(c=>vehicleCard(c)).join('')}</div>`
  :empty('Sua garagem está vazia','Cadastre seu carro, moto, clássico ou projeto: ficha técnica completa, galeria, QR Code para adesivo e opção de colocar à venda.')}
  <h3>◎ Explorar veículos da comunidade</h3>${empty('Nenhum outro veículo por aqui ainda','Quando outros membros cadastrarem carros e motos, as garagens públicas aparecem nesta seção.')}`}},
 explorar:{label:' Explorar',html:()=>{const cars=window._allVehicles&&window._allVehicles.length?window._allVehicles:store.data('vehicles',[]);return `<h2 class="section-title">Explorar Veículos</h2>
  <p style="color:#9aa3ae">Garagens públicas da comunidade VELORA</p>${pills(['Todos','Carro','Moto','Caminhão','Off-road','Clássico','Projeto','À venda','Favoritos'])}
  ${cars.length?`<div class="grid">${cars.map(c=>vehicleCard(c)).join('')}</div>`
  :empty('Nenhum veículo cadastrado ainda','A plataforma está limpa e pronta para uso real: cadastre o primeiro veículo da VELORA.')}`}},
 eventos:{label:' Eventos',html:()=>`<h2 class="section-title">Eventos Automotivos</h2>
  <p style="color:#9aa3ae">Calendário nacional de carros e motos · confirme presença e veja no mapa</p>
  <div class="notice"><div><h3>Atualização automática diária — Brasil</h3>
  <p>7 fonte(s) ativa(s) · 2 aguardando validação. Eventos completos de fonte oficial são publicados; incompletos aguardam validação.</p></div>
  <div><button class="pill" onclick="render('mapa')">Mapa</button> <button class="pill active" onclick="render('organizador')">+ Criar evento</button></div></div>
  ${pills(['Todas as datas','Hoje','Esta semana','Este mês'])}
  <div class="pills">${['Todos','Encontros','Motos','Drift','Track Day','Arrancada','Exposições','Antigos','JDM','Tuning','Rebaixados','Off-road','Rally'].map((c,i)=>`<button class="pill ${i==0?'active':''}" onclick="filterEvents('${c}',this)">${c}</button>`).join('')}</div>
  <div style="display:flex;align-items:center;gap:12px;margin:14px 0"><b>🇧🇷 Brasil</b><button id="country-toggle" onclick="toggleCountry()" style="width:64px;height:32px;border-radius:99px;border:1px solid #333;background:#1a1f26;position:relative;cursor:pointer"><span id="country-knob" style="position:absolute;top:3px;left:3px;width:24px;height:24px;border-radius:50%;background:#e10600;transition:.25s"></span></button><b>🇺🇸 EUA</b></div>
  <div class="grid" id="events-grid">${EVENTS.filter(e=>!/FL|TX|EUA/.test(e.place)).map(eventCard).join('')}</div><script>window._country='BR'</script>`},
 lives:{label:' Velora Live',html:()=>`<h2 class="section-title">Velora Live</h2>
  <p style="color:#9aa3ae">Lives de eventos do Brasil e dos EUA, transmissões da comunidade e seu estúdio</p>
  <div class="pills"><button class="pill active" onclick="liveTab('agora',this)">Ao vivo agora</button><button class="pill" onclick="liveTab('eventos',this)">Lives de eventos</button><button class="pill" onclick="liveTab('transmitir',this)">Transmitir</button></div>
  <div class="notice"><div><h3>Grade automática diária — Brasil e EUA</h3>
  <p>Só entram transmissões oficiais verificáveis (YouTube/Twitch do evento); sem link oficial, a grade fica vazia — nada é inventado nem retransmitido sem permissão.</p></div></div>
  <div id="live-agora"><h3 class="live-section-title">● Ao vivo agora</h3><p class="live-section-sub">Transmissões automotivas acontecendo neste momento</p><div class="grid" id="yt-lives"><p style="color:#9aa3ae">Buscando lives ao vivo…</p></div><script>loadYtLives()</script>${pills(['Todos','Brasil','EUA'])}${pills(['Todas','Encontros','Corrida','Drift','Arrancada','Track Day','Exposição','Rally','Motoclubes'])}
  
</div><div id="live-transmitir" hidden><h3 class="live-section-title"> Seu estúdio</h3><p class="live-section-sub">Transmita direto da VELORA ou cole o link da sua live</p><div class="card" id="live-studio"><h3> Transmitir ao vivo na VELORA</h3>
<label>Título da live<input id="ls-title" placeholder="Ex.: Drift em Balneário Camboriú"></label>
<div class="row"><label>Cidade<input id="ls-city" placeholder="Balneário Camboriú/SC"></label>
<label>Local do evento<input id="ls-place" placeholder="Speedway Music Park"></label></div>
<label>Ou cole o link da transmissão (YouTube/Twitch)<input id="ls-link" placeholder="https://youtube.com/live/..."></label>
<div style="display:flex;gap:10px;flex-wrap:wrap;margin:12px 0">
<button class="primary" onclick="startCam('environment')"> Câmera traseira</button>
<button class="ghost" onclick="startCam('user')"> Câmera frontal</button>
<button class="primary" onclick="goLive()">● Entrar ao vivo</button>
<button class="ghost" onclick="toggleMic()"> Microfone</button>
<button class="ghost" onclick="toggleCam()"> Câmera</button>
<button class="ghost" onclick="endLive()" style="border-color:#e10600;color:#ff6b61"> Encerrar live</button>
<span id="ls-viewers" class="hint"></span></div>
<video id="ls-video" autoplay muted playsinline style="width:100%;border-radius:16px;background:#000;aspect-ratio:16/9"></video>
<div id="ls-embed"></div>
<iframe id="ls-map" style="width:100%;height:260px;border:0;border-radius:16px;margin-top:12px" loading="lazy"></iframe>
<div id="ls-chat" style="max-height:180px;overflow:auto;margin-top:12px"></div>
<div style="display:flex;gap:8px"><input id="ls-msg" placeholder="Mensagem no chat ao vivo" style="flex:1"><button class="primary" onclick="sendChat()">Enviar</button></div>
</div>
<script>
window.startCam=async mode=>{try{const st=await navigator.mediaDevices.getUserMedia({video:{facingMode:mode},audio:true});document.getElementById('ls-video').srcObject=st}catch(e){alert('Permita a câmera para transmitir')}};
window.goLive=async()=>{try{const pv=document.getElementById('ls-video');if(pv&&pv.srcObject){pv.srcObject.getTracks().forEach(t=>t.stop());pv.srcObject=null}
 if(!window.LivekitClient){await new Promise((res,rej)=>{const sc=document.createElement('script');sc.src='https://cdn.jsdelivr.net/npm/livekit-client/dist/livekit-client.umd.min.js';sc.onload=res;sc.onerror=rej;document.head.appendChild(sc)})}
 const roomName='velora-'+(document.getElementById('ls-city').value||'live').toLowerCase().replace(/[^a-z0-9]+/g,'-');
 const d=await (await fetch('/api/livekit-token?room='+encodeURIComponent(roomName)+'&identity='+encodeURIComponent(currentUser().username||'visitante'))).json();
 const room=new LivekitClient.Room();window._lkRoom=room;
 room.on(LivekitClient.RoomEvent.TrackSubscribed,(track,pub,part)=>{if(track.kind==='video'){const v=document.getElementById('ls-video');track.attach(v)}});
 room.on(LivekitClient.RoomEvent.DataReceived,data=>{document.getElementById('ls-chat').innerHTML+='<p>'+new TextDecoder().decode(data)+'</p>'});
 await room.connect(d.url,d.token);
 await room.localParticipant.enableCameraAndMicrophone();
 const pub=[...room.localParticipant.videoTrackPublications.values()][0];
 if(pub&&pub.track)pub.track.attach(document.getElementById('ls-video'));
}catch(e){console.error(e)}const city=document.getElementById('ls-city').value,place=document.getElementById('ls-place').value,link=document.getElementById('ls-link').value;
 document.getElementById('ls-map').src='https://www.google.com/maps?q='+encodeURIComponent(place+' '+city)+'&output=embed';
 if(link){const id=(link.match(/(?:v=|live\/|youtu.be\/)([\w-]{6,})/)||[])[1];
  document.getElementById('ls-embed').innerHTML=id?'<iframe width="100%" height="360" src="https://www.youtube.com/embed/'+id+'?autoplay=1" allowfullscreen style="border:0;border-radius:16px"></iframe>':'<button class="primary" onclick="window.open(\''+link+'\',\'_blank\')">Assistir transmissão</button>'}
 document.getElementById('ls-chat').innerHTML+='<p>● Você está ao vivo na VELORA</p>'};
window.sendChat=()=>{const i=document.getElementById('ls-msg');if(!i.value)return;const msg='<b>'+(currentUser().username||'Você')+':</b> '+i.value;document.getElementById('ls-chat').innerHTML+='<p>'+msg+'</p>';if(window._lkRoom)window._lkRoom.localParticipant.publishData(new TextEncoder().encode(msg),{reliable:true});i.value=''};
</script>
<form class="card inline-form" id="live-form"><h3>Cadastrar transmissão oficial</h3>
  <label>Título<input name="title" required placeholder="Nome do evento"></label>
  <label>Link oficial (YouTube/Twitch)<input name="url" type="url" required placeholder="https://"></label>
  <button class="primary">Cadastrar transmissão</button></form>
  ${store.data('lives',[]).length?store.data('lives',[]).map(l=>`<article class="card"><h3>${esc(l.title)}</h3><button class="ghost" onclick="window.open('${esc(l.url)}','_blank')">Assistir</button></article>`).join('')
  :empty('Nenhuma transmissão oficial na grade','A grade é atualizada automaticamente todos os dias a partir de canais oficiais do Brasil e dos EUA.')}`},
 mapa:{label:' Mapa',html:()=>`<h2 class="section-title">Mapa Automotivo</h2>
  <p style="color:#9aa3ae">Eventos e transmissões ao vivo pelo Brasil. Toque em um marcador ou na lista.</p>
  ${pills(['Tudo','Eventos','Lives'])}
  <div style="display:flex;align-items:center;gap:12px;margin:14px 0"><b>🇧🇷 Brasil</b><button onclick="toggleMapCountry()" style="width:64px;height:32px;border-radius:99px;border:1px solid #333;background:#1a1f26;position:relative;cursor:pointer"><span id="map-knob" style="position:absolute;top:3px;left:3px;width:24px;height:24px;border-radius:50%;background:#e10600;transition:.25s"></span></button><b>🇺🇸 EUA</b></div>
  <div class="grid" id="map-grid">${EVENTS.filter(e=>!/FL|TX|EUA/.test(e.place)).map(e=>`<article class="card"><h3>${e.name}</h3><p>${e.place}</p>
  <button class="primary" onclick="window.open('${route(e.place)}','_blank')">Traçar rota</button>
  <button class="ghost" onclick="window.open('${waze(e.place)}','_blank')">Waze</button></article>`).join('')}</div>`},
 livemap:{label:' Live Map',html:()=>`<h2 class="section-title">Live Map</h2>
  <p style="color:#9aa3ae">A VELORA girando: lives com localização compartilhada e eventos confirmados.</p>
  ${pills(['Transmissões ao vivo','Eventos','Mapa 2D'])}<div class="globe"><button class="globe-pin" style="left:38%;top:62%" title="Brasil" onclick="render('eventos')"></button><button class="globe-pin" style="left:24%;top:34%" title="EUA" onclick="render('eventos')"></button></div>
  <p style="text-align:center;color:#9aa3ae">3 eventos confirmados no mapa · 0 lives agora</p>`},
 comunidade:{label:' Comunidade',html:()=>{const posts=store.data('posts',[]);return `<h2 class="section-title">Comunidade</h2>
  <p style="color:#9aa3ae">Feed de quem vive carros e motos — ordenado por relevância e seus interesses</p>
  <h3>◉ Momentos <small style="color:#8b949e">· 24h na estrada</small></h3>
  ${pills(['Tudo','JDM','Superesportivos','Motos','Off-road','Clássicos','Drift','Eventos locais','Encontros','+ Enquete','+ Momento'])}
  <form class="card inline-form" id="post-form"><h3>Nova publicação</h3>
  <label>O que está acontecendo na sua garagem?<input name="text" required placeholder="Conte para a comunidade"></label>
  <button class="primary">Publicar</button></form>
  ${posts.length?posts.map(p=>`<article class="card"><p>${esc(p.text)}</p><small>@${esc(p.username)}</small></article>`).join('')
  :empty('Nada por aqui ainda','Nenhuma publicação neste interesse. Publique a primeira!')}
  <div class="grid"><article class="card"><h3>Clubes e organizadores</h3><p>Nenhum clube ou organizador cadastrado ainda.</p></article>
  <article class="card"><h3>Seus interesses</h3><p>Defina interesses no seu perfil para personalizar o feed.</p>
  <button class="ghost" onclick="render('perfil')">Editar interesses</button></article></div>`}},
 marketplace:{label:' Marketplace',html:()=>{const ads=store.data('ads',[]);return `<h2 class="section-title">Marketplace</h2>
  <p style="color:#9aa3ae">Carros, motos, peças e serviços da comunidade</p>
  ${pills(['Tudo','Carros','Motos','Peças','Acessórios','Rodas','Pneus','Equipamentos','Serviços'])}
  <form class="card inline-form" id="ad-form"><h3>Anunciar</h3>
  <label>Título<input name="title" required placeholder="Veículo, peça ou acessório"></label>
  <label>Preço (R$)<input name="price" placeholder="0,00"></label>
  <button class="primary">Criar anúncio</button></form>
  ${ads.length?`<div class="grid">${ads.map(a=>`<article class="card"><h3>${esc(a.title)}</h3><p>R$ ${esc(a.price||'a combinar')}</p><small>@${esc(a.username)}</small></article>`).join('')}</div>`
  :empty('Nenhum anúncio ainda','O marketplace começa limpo: nenhum anúncio fictício. Publique o primeiro.')}`}},
 organizador:{label:' Organizador',html:()=>{const evs=store.data('myevents',[]);return `<h2 class="section-title">Painel do Organizador</h2>
  <p style="color:#9aa3ae">Seus eventos, participantes e atualizações</p>
  <div class="stats"><div class="stat"><b>${evs.length}</b><span>MEUS EVENTOS</span></div>
  <div class="stat"><b>0</b><span>CONFIRMADOS</span></div><div class="stat"><b>0</b><span>INTERESSADOS</span></div></div>
  <form class="card inline-form" id="event-form"><h3>Criar evento</h3>
  <label>Nome do evento<input name="name" required placeholder="Encontro, passeio ou track day"></label>
  <div class="row"><label>Cidade<input name="city" placeholder="Cidade"></label><label>UF<input name="state" maxlength="2" placeholder="SC"></label></div>
  <label>Data<input name="date" type="date"></label>
  <button class="primary">Criar meu primeiro evento</button></form>
  ${evs.length?evs.map(e=>`<article class="card"><h3>${esc(e.name)}</h3><p>${esc(e.city)}/${esc(e.state)} · ${esc(e.date)}</p></article>`).join('')
  :empty('Você ainda não organiza eventos','Crie um encontro, passeio ou track day e acompanhe interessados e confirmados aqui.')}
  <article class="card"><h3>Níveis de acesso da equipe</h3><p>Proprietário, administrador, moderador e editor são os papéis previstos para clubes e organizadores.</p></article>`}},
 perfil:{label:'Perfil',html:()=>{const u=currentUser();const cars=store.data('vehicles',[]);return `
  <div class="cover"></div><div class="profile-head"><div class="avatar">${initials(u.name)}</div>
  <div style="flex:1"><h2 style="margin:0">${esc(u.name)}</h2><p style="color:#9aa3ae">@${esc(u.username)} · membro desde 2026${u.city?' · '+esc(u.city)+(u.state?'/'+esc(u.state):''):''}</p></div>
  <button class="pill" onclick="navigator.clipboard&&navigator.clipboard.writeText(location.href);this.textContent='Link copiado'">Compartilhar</button>
  <button class="pill active" onclick="document.getElementById('edit-profile').scrollIntoView({behavior:'smooth'})">Editar perfil</button></div>
  <article class="card"><h3>Patrocinadores e serviços</h3><p>${esc(u.sponsors||'Adicione suas marcas parceiras, oficina ou serviços em Editar perfil.')}</p></article>
  <div class="stats"><div class="stat"><b>${cars.length}</b><span>VEÍCULOS</span></div>
  <div class="stat"><b>0</b><span>SEGUIDORES</span></div><div class="stat"><b>0</b><span>SEGUINDO</span></div>
  <div class="stat"><b>0</b><span>EVENTOS</span></div></div>
  ${pills(['Garagem','Fotos','Publicações','Eventos','Favoritos','Info'])}
  ${cars.length?`<div class="grid">${cars.map(c=>vehicleCard(c)).join('')}</div>`:empty('Garagem vazia','Adicione seu primeiro veículo e gere o QR Code dele.')}
  <form class="card inline-form" id="edit-profile"><h3>Editar perfil</h3>
  <label>Nome<input name="name" value="${esc(u.name)}" required></label>
  <div class="row"><label>Cidade<input name="city" value="${esc(u.city||'')}"></label>
  <label>UF<input name="state" maxlength="2" value="${esc(u.state||'')}"></label></div>
  <label>Bio<input name="bio" value="${esc(u.bio||'')}" placeholder="Quem é você no universo automotivo"></label>
  <label>Patrocinadores e serviços<input name="sponsors" value="${esc(u.sponsors||'')}" placeholder="Marcas parceiras, oficina ou serviços"></label>
  <label>Interesses<input name="interests" value="${esc(u.interests||'')}" placeholder="JDM, drift, clássicos..."></label>
  <button class="primary">Salvar perfil</button><p class="hint" id="profile-ok"></p></form>`}},
 configuracoes:{label:' Configurações',html:()=>{const u=currentUser();return `<h2 class="section-title">Configurações</h2>
  <p style="color:#9aa3ae">Conta, privacidade, notificações e seus dados (LGPD)</p>
  <article class="card"><h3>Conta</h3><p><b>${esc(u.name)}</b><br>@${esc(u.username)} · ${esc(u.email)}</p>
  <button class="pill active" onclick="render('perfil')">Editar perfil</button>
  <button class="pill" onclick="localStorage.removeItem('velora_session');location.reload()">Sair da conta</button></article>
  <article class="card"><h3>Integrações</h3><p><b>Login com Google</b> — aguardando Client ID OAuth e domínio oficial.</p>
  <p><b>Supabase</b> — cadastro multiusuário, fotos e dados em qualquer aparelho.</p>
  <p><b>LiveKit</b> — transmissão ao vivo para outros usuários.</p></article>
  <article class="card"><h3>Privacidade do perfil público</h3>
  <label class="check"><input type="checkbox" checked> Mostrar minha garagem</label>
  <label class="check"><input type="checkbox" checked> Mostrar eventos e publicações</label>
  <label class="check"><input type="checkbox"> Mostrar minha localização</label></article>
  <article class="card"><h3>Dados</h3><p>Apague os dados locais desta fase quando quiser recomeçar.</p>
  <button class="ghost" onclick="Object.keys(localStorage).filter(k=>k.startsWith('velora_')).forEach(k=>localStorage.removeItem(k));location.reload()">Apagar dados locais</button></article>`}}
});

// ===== Momentos: fotos e vídeos curtos, 24h =====
function activeMoments(){const now=Date.now();return cloudMoments.filter(m=>now-m.at<24*3600*1000)}
function momentStrip(){const ms=activeMoments();const u=currentUser();
 return `<div class="moment-strip">
 <button class="moment-dot moment-add" onclick="render('momentos')"><div class="moment-ring">+</div><small>Seu momento</small></button>
 ${ms.map((m,i)=>`<button class="moment-dot" onclick="openMoment(${i})"><div class="moment-ring">${
   m.type==='video'?`<video src="${m.src}" muted playsinline></video>`:`<img src="${m.src}" alt="">`
 }</div><small>@${esc(m.username)}</small></button>`).join('')}</div>`}
window.openMoment=function(i){const ms=activeMoments();const m=ms[i];if(!m)return;
 const mine=m.id&&m.user_id===localStorage.getItem('velora_sb_uid');
 if(m.id&&!mine&&sbToken())sbFetch('/rest/v1/moment_views',{method:'POST',headers:{Prefer:'resolution=ignore-duplicates,return=minimal'},body:JSON.stringify({moment_id:m.id,viewer_id:localStorage.getItem('velora_sb_uid'),viewer_username:currentUser().username})}).catch(()=>{});
 const secs=m.type==='video'?Math.min(60,m.duration||15):6;
 const el=document.createElement('div');el.className='moment-viewer';
 el.innerHTML=`<div class="moment-stage"><div class="moment-bar"><i></i></div>
 <div class="moment-meta"><strong>@${esc(m.username)}</strong><span><button class="moment-close" id="mv-menu" aria-label="Opções">•••</button>
 <button class="moment-close" aria-label="Fechar"></button></span></div>
 ${m.type==='video'?`<video src="${m.src}" autoplay playsinline></video>`:`<img src="${m.src}" alt="">`}
 ${m.overlay?`<div class="moment-overlay" style="${overlayCss(m.overlayStyle)}">${esc(m.overlay)}</div>`:''}${m.caption?`<div class="moment-caption">${esc(m.caption)}</div>`:''}
 ${mine?`<button class="mv-views-btn" id="mv-views"> Visualizações</button>`:''}
 <div class="mv-sheet" id="mv-sheet" hidden></div></div>`;
 document.body.appendChild(el);
 const bar=el.querySelector('.moment-bar i');requestAnimationFrame(()=>{bar.style.transitionDuration=secs+'s';bar.style.width='100%'});
 let t=setTimeout(()=>{close();if(i+1<ms.length)openMoment(i+1)},secs*1000);
 const close=()=>{clearTimeout(t);el.remove()};
 const pause=()=>clearTimeout(t);
 el.querySelectorAll('.moment-close')[1].onclick=close;
 el.onclick=e=>{if(e.target===el)close()};
 const sheet=el.querySelector('#mv-sheet');
 async function showViews(){pause();sheet.hidden=false;sheet.innerHTML='<h4>Quem visualizou</h4><p>Carregando...</p>';
  try{const rows=await sbFetch('/rest/v1/moment_views?moment_id=eq.'+m.id+'&select=viewer_username,created_at&order=created_at.desc');
   sheet.innerHTML='<h4> '+rows.length+' visualização(ões)</h4>'+(rows.length?rows.map(r=>'<p>@'+esc(r.viewer_username)+' · '+new Date(r.created_at).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})+'</p>').join(''):'<p>Ninguém visualizou ainda.</p>')}
  catch(e){sheet.innerHTML='<p>Visualizações ainda não ativadas no banco.</p>'}}
 el.querySelector('#mv-menu').onclick=()=>{pause();sheet.hidden=!sheet.hidden;
  sheet.innerHTML=`<h4>Opções do Momento</h4>
  ${mine?`<button id="mv-edit"> Editar legenda</button><button id="mv-del"> Excluir</button><button id="mv-see"> Visualizações</button>`:''}
  <button id="mv-save"> Salvar no aparelho</button>`;
  const ed=sheet.querySelector('#mv-edit');if(ed)ed.onclick=()=>{close();editMoment(m.id)};
  const del=sheet.querySelector('#mv-del');if(del)del.onclick=()=>{close();deleteMoment(m.id)};
  const see=sheet.querySelector('#mv-see');if(see)see.onclick=showViews;
  sheet.querySelector('#mv-save').onclick=async()=>{const b=await (await fetch(m.src)).blob();
   const a=document.createElement('a');a.href=URL.createObjectURL(b);
   a.download='velora-momento.'+(m.type==='video'?'mp4':'jpg');a.click()}};
 const vb=el.querySelector('#mv-views');if(vb)vb.onclick=showViews;
 let startY=null;
 el.addEventListener('touchstart',e=>startY=e.touches[0].clientY,{passive:true});
 el.addEventListener('touchend',e=>{if(startY===null)return;const dy=e.changedTouches[0].clientY-startY;
  if(mine&&dy<-60)showViews(); if(dy>90)close(); startY=null},{passive:true});}
views.momentos={label:'Momentos',html:()=>{const ms=activeMoments();return `
 <div class="moments-hero"><div><span class="moments-kicker">VELORA · 24H NA ESTRADA</span>
 <h2>Momentos</h2><p>Foto ou vídeo de até 60 segundos, com efeito, texto do seu jeito e legenda sobre a mídia. Some em 24 horas.</p></div>
 <div class="moments-hero-badge">◉</div></div>
 ${momentStrip()}
 <form class="card inline-form" id="moment-form"><h3>Publicar momento</h3>
 <label class="upload-drop"> Toque para escolher foto ou vídeo curto
 <input name="media" type="file" accept="image/*,video/*" required style="display:block;margin:14px auto 0"></label>
 <div id="moment-preview"></div>
 <div class="moment-effects" id="moment-effects">${[['original','Original'],['racing','Racing'],['noturno','Noturno'],['cromo','Cromo'],['sunset','Sunset'],['pb','P&B']].map(([k,n],i)=>`<button type="button" data-effect="${k}" class="${i?'':'active'}">${n}</button>`).join('')}
 <button type="button" id="moment-rotate">↻ Girar</button></div>
 <label>Legenda sobre a imagem/vídeo<input name="overlay" id="overlay-text" maxlength="60" placeholder="Ex.: Noite de estrada"></label>
 <div class="overlay-tools">
  <label>Tamanho<input type="range" id="overlay-size" min="16" max="64" value="28"></label>
  <label>Fonte<select id="overlay-font">
   <option value="Inter,Arial">Moderna</option><option value="'Space Grotesk',Arial">Racing</option>
   <option value="Georgia,serif">Clássica</option><option value="'Comic Sans MS',cursive">Divertida</option>
   <option value="'Courier New',monospace">Mono</option></select></label>
  <div class="overlay-colors" id="overlay-colors">${['#ffffff','#e10600','#ffd60a','#00e5ff','#7CFC00','#ff7ac8','#000000'].map((c,i)=>`<button type="button" data-color="${c}" style="background:${c}" class="${i?'':'active'}" aria-label="Cor"></button>`).join('')}</div>
  <div class="overlay-emojis" id="overlay-emojis">${['','','️','','️','','','','',''].map(e=>`<button type="button">${e}</button>`).join('')}</div>
  <p class="hint">Arraste o texto sobre a prévia para posicionar.</p>
 </div>
 <label>Legenda<input name="caption" maxlength="120" placeholder="Onde você está rodando?"></label>
 <button class="primary">Publicar momento</button>
 <p class="hint" id="moment-msg">${localStorage.getItem('velora_sb_token')?'':' Você está com uma conta antiga deste navegador. Saia e crie uma conta nova para publicar na nuvem e ver Editar/Excluir.'}</p></form>
 ${ms.length?`<div class="grid">${ms.map((m,i)=>`<article class="card" style="padding:0;overflow:hidden;cursor:pointer" onclick="openMoment(${i})">
   <div style="position:relative">${m.type==='video'?`<video src="${m.src}" muted playsinline style="width:100%;height:320px;object-fit:cover;display:block"></video>`
   :`<img src="${m.src}" alt="" style="width:100%;height:320px;object-fit:cover;display:block">`}
   ${m.overlay?`<div class="moment-overlay" style="${overlayCss(m.overlayStyle)}">${esc(m.overlay)}</div>`:''}</div>
   <div style="padding:16px"><strong>@${esc(m.username)}</strong><p>${esc(m.caption||'')}</p>
 ${m.id&&m.user_id===localStorage.getItem('velora_sb_uid')?`<div class="moment-actions"><button onclick="event.stopPropagation();editMoment('${m.id}')"> Editar</button><button onclick="event.stopPropagation();deleteMoment('${m.id}')"> Excluir</button></div>`:''}</div></article>`).join('')}</div>`
 :empty('Nenhum momento ativo','Publique a primeira foto ou vídeo curto da estrada.')}`}};

const ICONS={discover:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/>',garagem:'<path d="M4 16l2-6h12l2 6M5 16h14v4H5zM7 20v-4M17 20v-4"/>',explorar:'<circle cx="11" cy="11" r="7"/><path d="M21 21l-4-4"/>',eventos:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',lives:'<circle cx="12" cy="12" r="3"/><path d="M5 5a10 10 0 000 14M19 5a10 10 0 010 14"/>',mapa:'<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14"/>',livemap:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',comunidade:'<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3 3-5 6-5s6 2 6 5M16 5a3 3 0 010 6M21 20c0-3-2-4-4-5"/>',marketplace:'<path d="M4 7h16l-1 13H5L4 7zM8 10V6a4 4 0 018 0v4"/>',organizador:'<path d="M8 21h8M12 17v4M6 3h12v6a6 6 0 01-12 0V3zM6 5H3a3 3 0 003 4M18 5h3a3 3 0 01-3 4"/>',configuracoes:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>'};
const icon=k=>`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-4px;margin-right:10px">${ICONS[k]||''}</svg>`;
$('#nav').innerHTML=['discover','garagem','explorar','eventos','lives','mapa','livemap','comunidade','marketplace','organizador','configuracoes'].map(k=>[k,views[k]]).map(([k,v])=>`<button data-view="${k}" onclick="render('${k}')">${icon(k)}${v.label.trim()}</button>`).join('');
(function(){const q=new URLSearchParams(location.search);const carro=q.get('carro'),perfil=q.get('perfil');
 if(!carro&&!perfil)return;
 const title=carro?carro:'@'+perfil;
 document.body.innerHTML=`<main style="min-height:100dvh;background:#080a0d;color:#fff;font-family:Arial;padding:28px;box-sizing:border-box">
 <div style="max-width:720px;margin:auto;text-align:center">
 <h1 style="letter-spacing:4px">VELORA</h1><p style="color:#ff3b32;font-weight:700">MAIS QUE MÁQUINAS. UMA COMUNIDADE EM MOVIMENTO.</p>
 <section style="background:#12161d;border:1px solid #2a313b;border-radius:24px;padding:32px;margin-top:28px">
 <p style="color:#9aa3ae">${carro?'Veículo na VELORA':'Perfil na VELORA'}</p>
 <h2 style="font-size:42px;margin:10px 0">${title}</h2>
 <p style="color:#c9d1d9">${carro?'Ficha técnica, modificações, fotos e informações de venda deste veículo.':'Garagem, veículos, Momentos e comunidade deste usuário.'}</p>
 <div id="public-vehicle" style="color:#c9d1d9">Carregando ficha e fotos…</div><p style="color:#9aa3ae">Você está visualizando sem conta. Para curtir, comentar, seguir ou interagir, entre na VELORA.</p>
 <button onclick="location.href='/'" style="background:#e10600;color:#fff;border:0;border-radius:99px;padding:16px 30px;font-weight:800;cursor:pointer">Venha fazer parte da comunidade</button>
 </section></div></main>`})();

showApp();

/* Editor de Momento tela cheia, estilo stories */
(function(){
 let file=null,zoom=1,panX=0,panY=0,ov={x:50,y:50,size:34,font:'Inter,Arial',color:'#ffffff'},filter='none',panel='';
 function openEditor(){
  const ed=document.createElement('div');ed.className='story-editor';ed.id='story-editor';
  ed.innerHTML=`<div class="story-stage">
   <div class="story-media"></div>
   <div class="story-empty"><div><button class="story-pick" type="button">+</button>
   <h3>Seu Momento</h3><p>Toque no botão para escolher foto ou vídeo de até 60 segundos.</p></div></div>
   <div class="story-text" hidden></div>
   <div class="story-top">
     <button class="story-close" type="button">×</button>
     <button data-panel="text" type="button" title="Texto">Aa</button>
     <button data-panel="emoji" type="button" title="Emojis"></button>
     <button data-panel="effects" type="button" title="Efeitos"></button>
     <button data-panel="music" type="button" title="Música"></button>
   </div>
   <div class="story-panel" hidden></div>
   <div class="story-bottom">
     <input class="story-caption" placeholder="Legenda do Momento">
     <button class="story-send" type="button" title="Publicar"></button>
   </div>
   <input type="file" accept="image/*,video/*" hidden>
  </div>`;
  document.body.appendChild(ed);
  const input=ed.querySelector('input[type=file]'),media=ed.querySelector('.story-media'),
   empty=ed.querySelector('.story-empty'),txt=ed.querySelector('.story-text'),pan=ed.querySelector('.story-panel');
  const paint=()=>{txt.style.left=ov.x+'%';txt.style.top=ov.y+'%';txt.style.fontSize=ov.size+'px';
   txt.style.fontFamily=ov.font;txt.style.color=ov.color;txt.hidden=!txt.textContent};
  ed.querySelector('.story-pick').onclick=()=>input.click();
  ed.querySelector('.story-close').onclick=()=>ed.remove();
  input.onchange=()=>{file=input.files[0];if(!file)return;const url=URL.createObjectURL(file);
   media.innerHTML=file.type.startsWith('video')?`<video src="${url}" autoplay muted loop playsinline></video>`:`<img src="${url}">`;
   empty.hidden=true;zoom=1;panX=0;panY=0;applyTransform()};
  const applyTransform=()=>{const m=media.querySelector('img,video');
   if(m)m.style.transform=`translate(${panX}px,${panY}px) scale(${zoom})`};
  let drag=null,pinch=0;
  media.onpointerdown=e=>{drag={x:e.clientX-panX,y:e.clientY-panY}};
  media.onpointermove=e=>{if(!drag)return;panX=e.clientX-drag.x;panY=e.clientY-drag.y;applyTransform()};
  media.onpointerup=media.onpointerleave=()=>drag=null;
  media.onwheel=e=>{e.preventDefault();zoom=Math.min(4,Math.max(1,zoom+(e.deltaY<0?.12:-.12)));applyTransform()};
  media.ontouchmove=e=>{if(e.touches.length===2){e.preventDefault();
   const d=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);
   if(pinch)zoom=Math.min(4,Math.max(1,zoom*d/pinch));pinch=d;applyTransform()}};
  media.ontouchend=()=>pinch=0;
  media.ondblclick=()=>{zoom=zoom>1?1:2;if(zoom===1){panX=0;panY=0}applyTransform()};
  ed.querySelectorAll('[data-panel]').forEach(b=>b.onclick=()=>{
   panel=panel===b.dataset.panel?'':b.dataset.panel;pan.hidden=!panel;if(!panel)return;
   if(panel==='text')pan.innerHTML=`<input type="text" placeholder="Escreva sobre a imagem">
     <input type="range" min="16" max="64" value="${ov.size}" style="width:100%;accent-color:#e10600">
     <div class="overlay-colors">${['#ffffff','#e10600','#ffd60a','#00e5ff','#7CFC00','#ff7ac8','#000000'].map(c=>`<button type="button" data-c="${c}" style="background:${c};width:34px;height:34px;border-radius:50%;border:2px solid #fff3"></button>`).join('')}</div>
     <div class="moment-effects">${[['Moderna','Inter,Arial'],['Racing',"'Space Grotesk',Arial"],['Clássica','Georgia,serif'],['Divertida',"'Comic Sans MS',cursive"],['Mono',"'Courier New',monospace"]].map(f=>`<button type="button" class="pill" data-f="${f[1]}">${f[0]}</button>`).join('')}</div>`;
   if(panel==='emoji')pan.innerHTML=`<div class="overlay-emojis">${['','','️','','️','','','','',''].map(e=>`<button type="button" class="pill" data-e="${e}">${e}</button>`).join('')}</div>`;
   if(panel==='effects')pan.innerHTML=`<div class="moment-effects">${[['Original','none'],['Racing','contrast(1.25) saturate(1.4)'],['Noturno','brightness(.75) contrast(1.2)'],['Cromo','grayscale(.7) contrast(1.2)'],['Sunset','sepia(.45) saturate(1.5) hue-rotate(-12deg)'],['P&B','grayscale(1)']].map(f=>`<button type="button" class="pill" data-filter="${f[1]}">${f[0]}</button>`).join('')}</div>`;
   if(panel==='music')pan.innerHTML=`<p class="hint">Música nos Momentos entra na próxima fase, com catálogo licenciado. Por enquanto, capricha no texto e nos efeitos. </p>`;
   const ti=pan.querySelector('input[type=text]');
   if(ti){ti.value=txt.textContent;ti.oninput=()=>{txt.textContent=ti.value;paint()};ti.focus()}
   const rg=pan.querySelector('input[type=range]');if(rg)rg.oninput=()=>{ov.size=+rg.value;paint()};
   pan.querySelectorAll('[data-c]').forEach(x=>x.onclick=()=>{ov.color=x.dataset.c;paint()});
   pan.querySelectorAll('[data-f]').forEach(x=>x.onclick=()=>{ov.font=x.dataset.f;paint()});
   pan.querySelectorAll('[data-e]').forEach(x=>x.onclick=()=>{txt.textContent+=x.dataset.e;paint()});
   pan.querySelectorAll('[data-filter]').forEach(x=>x.onclick=()=>{filter=x.dataset.filter;
    const m=media.querySelector('img,video');if(m)m.style.filter=filter});
  });
  txt.onpointerdown=e=>{txt.setPointerCapture(e.pointerId);
   const move=ev=>{const r=ed.querySelector('.story-stage').getBoundingClientRect();
    ov.x=Math.min(92,Math.max(8,(ev.clientX-r.left)/r.width*100));
    ov.y=Math.min(92,Math.max(8,(ev.clientY-r.top)/r.height*100));paint()};
   txt.onpointermove=move;txt.onpointerup=()=>txt.onpointermove=null};
  ed.querySelector('.story-send').onclick=async()=>{
   if(!file){input.click();return}
   const cap=ed.querySelector('.story-caption').value;
   try{await cloudPublishMoment(file,JSON.stringify({o:txt.textContent,c:cap,s:ov}));
    ed.remove();render('momentos')}catch(err){alert(err.message||err)}};
 }
 document.addEventListener('click',e=>{
  if(e.target.closest('.moment-add')){e.preventDefault();openEditor()}
 });
})();

window.setQrTarget=(name,t)=>{const cars=store.data('vehicles',[]);const c=cars.find(x=>x.name===name);if(c){c.qrTarget=t;store.save('vehicles',cars);render('garagem')}};

window.toggleCountry=()=>{window._country=window._country==='BR'?'US':'BR';const us=window._country==='US';document.getElementById('country-knob').style.left=us?'35px':'3px';document.getElementById('events-grid').innerHTML=EVENTS.filter(e=>us?/FL|TX|EUA/.test(e.place):!/FL|TX|EUA/.test(e.place)).map(eventCard).join('')};

window.downloadQr=name=>{const cars=store.data('vehicles',[]);const c=cars.find(x=>x.name===name)||{name};
 const target=c.qrTarget==='perfil'?location.origin+'/?perfil='+encodeURIComponent((store.data('user',{})||{}).username||''):location.origin+'/?carro='+encodeURIComponent(c.name);
 const tpl=new Image(),img=new Image();img.crossOrigin='anonymous';let loaded=0;
 const draw=()=>{if(++loaded<2)return;const cv=document.createElement('canvas');cv.width=864;cv.height=1152;const x=cv.getContext('2d');
  x.drawImage(tpl,0,0,864,1152);x.drawImage(img,290,525,285,253);
  const a=document.createElement('a');a.download='velora-qr-'+c.name.replace(/\s+/g,'-').toLowerCase()+'.png';a.href=cv.toDataURL('image/png');a.click()};
 tpl.onload=draw;img.onload=draw;
 tpl.crossOrigin='anonymous';tpl.src='https://xtxyktsagekwsffzfaef.supabase.co/storage/v1/object/public/moments/a61195c7-db95-4c02-b2b7-62f58c743f3e/qr-card.png';
 img.src='https://api.qrserver.com/v1/create-qr-code/?size=600x600&margin=10&data='+encodeURIComponent(target)};

window.editVehicle=name=>{const cars=store.data('vehicles',[]);const c=cars.find(x=>x.name===name);if(!c)return;
 const n=prompt('Nome do veículo',c.name);if(n===null)return;
 const b=prompt('Marca',c.brand||'');if(b===null)return;
 const y=prompt('Ano',c.year||'');if(y===null)return;
 c.name=n.trim()||c.name;c.brand=b;c.year=y;store.save('vehicles',cars);render('garagem')};
window.deleteVehicle=name=>{if(!confirm('Excluir '+name+' da garagem?'))return;
 store.save('vehicles',store.data('vehicles',[]).filter(x=>x.name!==name));render('garagem')};

window.toggleMapCountry=()=>{window._mapCountry=window._mapCountry==='US'?'BR':'US';const us=window._mapCountry==='US';document.getElementById('map-knob').style.left=us?'35px':'3px';document.getElementById('map-grid').innerHTML=EVENTS.filter(e=>us?/FL|TX|EUA/.test(e.place):!/FL|TX|EUA/.test(e.place)).map(e=>`<article class="card"><h3>${e.name}</h3><p>${e.place}</p><button class="primary" onclick="window.open('${route(e.place)}','_blank')">Traçar rota</button><button class="ghost" onclick="window.open('${waze(e.place)}','_blank')">Waze</button></article>`).join('')};

window.toggleMic=()=>{if(window._lkRoom)window._lkRoom.localParticipant.setMicrophoneEnabled(!window._lkRoom.localParticipant.isMicrophoneEnabled)};
window.toggleCam=()=>{if(window._lkRoom)window._lkRoom.localParticipant.setCameraEnabled(!window._lkRoom.localParticipant.isCameraEnabled)};
window.endLive=()=>{if(window._lkRoom){window._lkRoom.disconnect();window._lkRoom=null}
 const v=document.getElementById('ls-video');if(v&&v.srcObject)v.srcObject.getTracks().forEach(t=>t.stop());
 document.getElementById('ls-chat').innerHTML+='<p> Live encerrada. Obrigado por assistir na VELORA!</p>'};
setInterval(()=>{const el=document.getElementById('ls-viewers');if(el&&window._lkRoom)el.textContent=' '+(window._lkRoom.remoteParticipants.size+1)+' na sala'},2000);

window.openVehicle=name=>{const c=store.data('vehicles',[]).find(x=>x.name===name);if(!c)return;
 const target=location.origin+'/?carro='+encodeURIComponent(c.name);
 const el=document.createElement('div');el.id='vehicle-detail';
 el.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.92);z-index:999;overflow:auto;padding:28px';
 el.innerHTML=`<button class="ghost" onclick="document.getElementById('vehicle-detail').remove()">← Voltar</button>
 <div style="max-width:980px;margin:20px auto">${c.photo?`<div style="position:relative"><img id="detail-img" src="${(c.photos&&c.photos[0])||c.photo}" style="width:100%;border-radius:24px">
 ${(c.photos&&c.photos.length>1)?`<button class="ghost" style="position:absolute;left:14px;top:45%;width:auto;padding:10px 16px;border-radius:99px;background:rgba(0,0,0,.65)" onclick="detailSlide('${c.name.replace(/'/g,'')}',-1)">‹</button>
 <button class="ghost" style="position:absolute;right:14px;top:45%;width:auto;padding:10px 16px;border-radius:99px;background:rgba(0,0,0,.65)" onclick="detailSlide('${c.name.replace(/'/g,'')}',1)">›</button>
 <span id="detail-count" style="position:absolute;bottom:14px;right:16px;background:rgba(0,0,0,.65);padding:4px 12px;border-radius:99px">1/${c.photos.length}</span>`:''}</div>`:''}
 <h2 style="font-size:2.6rem;text-transform:uppercase">${esc(c.name)}</h2><p>Dono: Você · ${esc(c.brand||'')} ${esc(c.year||'')}</p>
 <div class="spec-row"><div><span>CV</span><br><b style="color:#7CFC00">${(c.mods||'').match(/Potência: ([^·]+)/)?.[1]||'—'}</b></div>
 <div><span>KGFM</span><br><b>${(c.mods||'').match(/Torque: ([^·]+)/)?.[1]||'—'}</b></div>
 <div><span>PREÇO</span><br><b style="color:#ff3b32">${esc(c.price||'—')}</b></div></div>
 <div class="dyno"><h4> LISTA DE MODIFICAÇÕES</h4><div class="mods-grid">${(c.mods||'').split('·').filter(Boolean).map(m=>{const i=m.indexOf(':');return `<div style="background:#12161d;border:1px solid #232d39;border-radius:14px;padding:14px"><span style="color:#ff6b61;font-size:.75rem;letter-spacing:.12em;text-transform:uppercase">${esc(m.slice(0,i).trim())}</span><br><b style="font-size:1.1rem">${esc(m.slice(i+1).trim())}</b></div>`}).join('')||'<p>Sem modificações cadastradas</p>'}</div></div>
 <div class="dyno"><h4>QR CODE DESTE VEÍCULO</h4><img src="https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(target)}" width="180" style="background:#fff;padding:8px;border-radius:14px">
 <p><button class="primary" onclick="downloadQr('${c.name.replace(/'/g,'')}')"> Baixar cartão QR para imprimir</button>
 <button class="ghost" onclick="navigator.share?navigator.share({url:'${target}'}):navigator.clipboard.writeText('${target}')">Compartilhar</button></p></div>
 <div class="dyno"><h4>COMENTÁRIOS</h4><div id="vehicle-comments"><p style="color:#9aa3ae">Carregando…</p></div>
 <form onsubmit="event.preventDefault();commentVehicle('${c.name.replace(/'/g,'')}',this)"><input name="text" required placeholder="Escreva um comentário…" style="width:75%">
 <button class="primary" style="width:auto;padding:12px 20px">Enviar</button></form></div></div>`;
 document.body.appendChild(el)};

window.carSlide=(n,d)=>{const c=store.data('vehicles',[]).find(x=>x.name===n);if(!c||!c.photos)return;
 window._slide=window._slide||{};let i=((window._slide[n]||0)+d+c.photos.length)%c.photos.length;window._slide[n]=i;
 const img=document.getElementById('carimg-'+n);if(img)img.src=c.photos[i]};

window.likeVehicle=async(n,btn)=>{const uid=localStorage.getItem('velora_sb_uid');if(!uid||!sbToken()){alert('Entre com sua conta na nuvem para curtir.');return}
 try{await sbFetch('/rest/v1/vehicle_likes',{method:'POST',headers:{Prefer:'resolution=ignore-duplicates,return=minimal'},body:JSON.stringify({vehicle_name:n,owner_username:currentUser().username,user_id:uid,username:currentUser().username})});
 btn.innerHTML='️ <span>'+(parseInt(btn.textContent.replace(/\D/g,''))||0)+'</span>';loadVehicleCounts(n)}catch(e){alert('Curtidas ainda não ativadas no banco.')}};
window.commentVehicle=async(n,form)=>{const uid=localStorage.getItem('velora_sb_uid');if(!uid||!sbToken()){alert('Entre com sua conta na nuvem para comentar.');return}
 const text=new FormData(form).get('text');
 try{await sbFetch('/rest/v1/vehicle_comments',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify({vehicle_name:n,owner_username:currentUser().username,user_id:uid,username:currentUser().username,text})});
 form.reset();loadVehicleComments(n);loadVehicleCounts(n)}catch(e){alert('Comentários ainda não ativados no banco.')}};
window.loadVehicleComments=async n=>{const el=document.getElementById('vehicle-comments');if(!el)return;
 try{const rows=await sbFetch('/rest/v1/vehicle_comments?vehicle_name=eq.'+encodeURIComponent(n)+'&select=username,text,created_at&order=created_at.desc');
 el.innerHTML=rows.length?rows.map(r=>`<p><b>@${esc(r.username||'')}</b> ${esc(r.text)}</p>`).join(''):'<p style="color:#9aa3ae">Nenhum comentário ainda. Seja o primeiro!</p>'}catch(e){el.innerHTML='<p style="color:#9aa3ae">Comentários ainda não ativados no banco.</p>'}};
window.loadVehicleCounts=async n=>{try{
 const likes=await sbFetch('/rest/v1/vehicle_likes?vehicle_name=eq.'+encodeURIComponent(n)+'&select=user_id');
 const comments=await sbFetch('/rest/v1/vehicle_comments?vehicle_name=eq.'+encodeURIComponent(n)+'&select=id');
 const a=document.getElementById('likes-'+n),b=document.getElementById('comments-'+n);
 if(a)a.textContent=likes.length;if(b)b.textContent=comments.length}catch(e){}};
window.startCam=async mode=>{try{const st=await navigator.mediaDevices.getUserMedia({video:{facingMode:mode},audio:true});document.getElementById('ls-video').srcObject=st}catch(e){alert('Permita a câmera para transmitir')}};
window.goLive=async()=>{try{
 if(!window.LivekitClient){await new Promise((res,rej)=>{const sc=document.createElement('script');sc.src='https://cdn.jsdelivr.net/npm/livekit-client/dist/livekit-client.umd.min.js';sc.onload=res;sc.onerror=rej;document.head.appendChild(sc)})}
 const roomName='velora-'+(document.getElementById('ls-city').value||'live').toLowerCase().replace(/[^a-z0-9]+/g,'-');
 const d=await (await fetch('/api/livekit-token?room='+encodeURIComponent(roomName)+'&identity='+encodeURIComponent(currentUser().username||'visitante'))).json();
 const room=new LivekitClient.Room();window._lkRoom=room;
 room.on(LivekitClient.RoomEvent.TrackSubscribed,(track)=>{if(track.kind==='video')track.attach(document.getElementById('ls-video'))});
 room.on(LivekitClient.RoomEvent.DataReceived,data=>{document.getElementById('ls-chat').innerHTML+='<p>'+new TextDecoder().decode(data)+'</p>'});
 await room.connect(d.url,d.token);
 await room.localParticipant.enableCameraAndMicrophone();
 const pub=[...room.localParticipant.videoTrackPublications.values()][0];
 if(pub&&pub.track)pub.track.attach(document.getElementById('ls-video'));
 document.getElementById('ls-chat').innerHTML+='<p>● Você está ao vivo na VELORA</p>';
}catch(e){alert('Não foi possível entrar ao vivo: '+e.message)}};
window.toggleMic=()=>{if(window._lkRoom)window._lkRoom.localParticipant.setMicrophoneEnabled(!window._lkRoom.localParticipant.isMicrophoneEnabled)};
window.toggleCam=()=>{if(window._lkRoom)window._lkRoom.localParticipant.setCameraEnabled(!window._lkRoom.localParticipant.isCameraEnabled)};
window.endLive=()=>{if(window._lkRoom)window._lkRoom.disconnect();const v=document.getElementById('ls-video');if(v&&v.srcObject)v.srcObject.getTracks().forEach(t=>t.stop());alert('Live encerrada')};
window.sendChat=()=>{const i=document.getElementById('ls-msg');if(!i.value)return;const msg='<b>'+(currentUser().username||'Você')+':</b> '+i.value;document.getElementById('ls-chat').innerHTML+='<p>'+msg+'</p>';if(window._lkRoom)window._lkRoom.localParticipant.publishData(new TextEncoder().encode(msg),{reliable:true});i.value=''};
const _origRender=window.render;
window.render=function(name){_origRender(name);if(name==='lives')loadYtLives()};
async function loadCloudVehicles(){try{const rows=await sbFetch('/rest/v1/vehicles?select=*&order=created_at.desc');
 const mine=rows.filter(r=>r.username===(currentUser()||{}).username).map(r=>({name:r.name,brand:r.brand,year:r.year,photo:r.photo_url,photos:r.photo_url?[r.photo_url]:[],mods:r.mods||'',price:r.price||'',owner:r.username}));
 const local=store.data('vehicles',[]);
 const merged=[...mine,...local.filter(l=>!mine.some(m=>m.name===l.name))];
 store.save('vehicles',merged);
 window._allVehicles=rows.map(r=>({name:r.name,brand:r.brand,year:r.year,photo:r.photo_url,photos:r.photo_url?[r.photo_url]:[],mods:r.mods||'',price:r.price||'',owner:r.username}));
}catch(e){}}
const _showApp=showApp;
showApp=function(){_showApp();loadCloudVehicles().then(()=>{if(window._view==='garagem'||window._view==='explorar')render(window._view)})};
window.liveTab=(tab,btn)=>{btn.parentNode.querySelectorAll('.pill').forEach(p=>p.classList.remove('active'));btn.classList.add('active');
 const agora=document.getElementById('live-agora'),trans=document.getElementById('live-transmitir');
 if(agora)agora.hidden=tab==='transmitir';
 if(trans)trans.hidden=tab!=='transmitir';
 if(tab==='eventos'&&agora)agora.scrollIntoView({behavior:'smooth'})};
window.filterEvents=(cat,btn)=>{btn.parentNode.querySelectorAll('.pill').forEach(p=>p.classList.remove('active'));btn.classList.add('active');
 const grid=document.getElementById('events-grid');if(!grid)return;
 const list=EVENTS.filter(e=>(window._country==='US'?/FL|TX|EUA/.test(e.place):!/FL|TX|EUA/.test(e.place))&&(cat==='Todos'||e.cat===cat));
 grid.innerHTML=list.length?list.map(eventCard).join(''):'<p style="color:#9aa3ae">Nenhum evento nesta categoria no momento.</p>'};
window.editVehicle=name=>{const cars=store.data('vehicles',[]);const c=cars.find(x=>x.name===name);if(!c)return;
 const get=k=>{const m=(c.mods||'').match(new RegExp(k+': ([^·]+)'));return m?m[1].trim():''};
 const fields=[['Motor','motor'],['Potência','hp'],['Torque','torque'],['Câmbio','cambio'],['Rodas','rodas'],['Pneus','pneus'],['Suspensão','suspensao'],['Freios','freios'],['Volante','volante'],['Bancos e cintos','bancos'],['Escape','escape'],['Turbo/preparação','turbo'],['Outras modificações','mods']];
 const el=document.createElement('div');el.id='edit-vehicle';
 el.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.8);z-index:1100;overflow:auto;padding:20px';
 el.innerHTML=`<form class="card" id="edit-vehicle-form" style="max-width:640px;margin:auto"><h3>Editar veículo</h3>
 <label>Nome<input name="name" value="${esc(c.name)}" required></label>
 <div class="row"><label>Marca<input name="brand" value="${esc(c.brand||'')}"></label><label>Ano<input name="year" value="${esc(c.year||'')}"></label></div>
 ${fields.map(f=>`<label>${f[0]}<input name="${f[1]}" value="${esc(get(f[0]))}"></label>`).join('')}
 <label>Preço de venda<input name="price" value="${esc(c.price||'')}"></label>
 <label>Fotos do veículo (pode escolher várias)<input name="photo" type="file" accept="image/*" multiple></label>
 <button class="primary">Salvar alterações</button>
 <button class="ghost" type="button" onclick="document.getElementById('edit-vehicle').remove()">Cancelar</button></form>`;
 document.body.appendChild(el);
 document.getElementById('edit-vehicle-form').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);
  c.name=f.get('name');c.brand=f.get('brand');c.year=f.get('year');c.price=f.get('price');
  c.mods=fields.filter(x=>f.get(x[1])).map(x=>x[0]+': '+f.get(x[1])).join(' · ');
  const files=f.getAll('photo').filter(x=>x&&x.size);
  if(files.length){c.photos=await Promise.all(files.map(file=>new Promise(res=>{const r=new FileReader();r.onload=()=>res(r.result);r.readAsDataURL(file)})));c.photo=c.photos[0]}
  store.save('vehicles',cars);
  try{const uid=localStorage.getItem('velora_sb_uid');if(uid&&sbToken())await sbFetch('/rest/v1/vehicles?user_id=eq.'+uid+'&name=eq.'+encodeURIComponent(name),{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify({name:c.name,brand:c.brand,year:c.year,mods:c.mods,price:c.price||null,photo_url:JSON.stringify(c.photos&&c.photos.length?c.photos:[c.photo].filter(Boolean))})})}catch(err){}
  el.remove();render('garagem')}};
const CIVIC={name:'Civic VTi',brand:'Honda',year:'1998',owner:'felipe.gios',mods:'Motor: Toyota 2JZ-GTE 3.0L Biturbo · Potência: 500 cv · Torque: 60 kgfm · Câmbio: Manual de 6 marchas · Rodas: Volk Racing TE37 · Pneus: Michelin Pilot Sport 4S · Suspensão: Coilover regulável · Freios: Brembo 4 pistões dianteiros e discos ventilados · Volante: Momo esportivo · Bancos e cintos: Concha Recaro + cintos de 4 pontos · Escape: Inox 3 polegadas, fluxo livre · Turbo/preparação: Biturbo original preparado, intercooler frontal, ECU programável e injeção otimizada · Outras modificações: Radiador de alta capacidade, diferencial autoblocante, reforço estrutural, embreagem reforçada e widebody discreto'};
const _loadCloudVehicles=loadCloudVehicles;
loadCloudVehicles=async function(){await _loadCloudVehicles();
 if(!window._allVehicles)window._allVehicles=[];
 if(!window._allVehicles.some(v=>v.name==='Civic VTi'))window._allVehicles.unshift(CIVIC);
 const local=store.data('vehicles',[]);
 const i=local.findIndex(v=>v.name==='Civic VTi'||v.name==='VTI Honda 98');
 if(i>=0){local[i]={...local[i],...CIVIC,photo:local[i].photo,photos:local[i].photos};store.save('vehicles',local)}
 else if((currentUser()||{}).username==='felipe.gios'){local.unshift(CIVIC);store.save('vehicles',local)}};
window.detailSlide=(n,d)=>{const c=store.data('vehicles',[]).find(x=>x.name===n)||(window._allVehicles||[]).find(x=>x.name===n);if(!c||!c.photos)return;
 window._dslide=window._dslide||{};let i=((window._dslide[n]||0)+d+c.photos.length)%c.photos.length;window._dslide[n]=i;
 const img=document.getElementById('detail-img');if(img)img.src=c.photos[i];
 const ct=document.getElementById('detail-count');if(ct)ct.textContent=(i+1)+'/'+c.photos.length};
(async function(){const q=new URLSearchParams(location.search);const carro=q.get('carro');if(!carro)return;
 const el=document.getElementById('public-vehicle');if(!el)return;
 let v=null;try{const rows=await sbFetch('/rest/v1/vehicles?name=eq.'+encodeURIComponent(carro)+'&select=*');v=rows[0]}catch(e){}
 if(!v&&carro==='Civic VTi')v={name:CIVIC.name,brand:CIVIC.brand,year:CIVIC.year,mods:CIVIC.mods,username:'felipe.gios'};
 if(!v){el.innerHTML='<p>Veículo não encontrado na nuvem ainda.</p>';return}
 window._pubPhotos=pubPhotos(v);el.innerHTML=`${v.photo_url?`<div style="position:relative"><img id="pub-img" src="${v.photo_url}" style="width:100%;border-radius:18px"><button onclick="pubSlide(-1)" style="position:absolute;left:12px;top:45%;background:rgba(0,0,0,.65);color:#fff;border:0;border-radius:99px;padding:10px 16px;cursor:pointer">‹</button><button onclick="pubSlide(1)" style="position:absolute;right:12px;top:45%;background:rgba(0,0,0,.65);color:#fff;border:0;border-radius:99px;padding:10px 16px;cursor:pointer">›</button></div>`:''}
 <p><b>${esc(v.brand||'')} ${esc(v.year||'')}</b> · dono @${esc(v.username||'')}</p>
 <div style="text-align:left">${(v.mods||'').split('·').filter(Boolean).map(m=>{const i=m.indexOf(':');return `<p><span style="color:#ff6b61;text-transform:uppercase;font-size:.75rem;letter-spacing:.1em">${esc(m.slice(0,i).trim())}</span><br><b>${esc(m.slice(i+1).trim())}</b></p>`}).join('')}</div>
 ${v.price?`<p>Preço: <b>${esc(v.price)}</b></p>`:''}`})();
window.pubSlide=d=>{const img=document.getElementById('pub-img');if(!img)return;
 const photos=window._pubPhotos&&window._pubPhotos.length?window._pubPhotos:[img.src];
 window._pub=(window._pub||0);window._pub=((window._pub+d)+photos.length)%photos.length;img.src=photos[window._pub]};
window.uploadVehiclePhotos=async files=>{const uid=localStorage.getItem('velora_sb_uid');if(!uid||!sbToken())return[];
 const urls=[];for(const file of files){const ext=(file.name.split('.').pop()||'jpg').toLowerCase();
  const path=uid+'/vehicle-'+Date.now()+'-'+Math.random().toString(36).slice(2)+'.'+ext;
  const r=await fetch(SB.url+'/storage/v1/object/moments/'+path,{method:'POST',headers:{apikey:SB.key,Authorization:'Bearer '+sbToken(),'Content-Type':file.type||'image/jpeg'},body:file});
  if(r.ok)urls.push(SB.url+'/storage/v1/object/public/moments/'+path)}
 return urls};
window.pubPhotos=v=>{try{const a=JSON.parse(v.photo_url);if(Array.isArray(a))return a}catch(e){}return v.photo_url?[v.photo_url]:[]};
async function syncLocalVehicles(){const uid=localStorage.getItem('velora_sb_uid');if(!uid||!sbToken())return;
 for(const c of store.data('vehicles',[])){
  const photos=(c.photos&&c.photos.length?c.photos:[c.photo].filter(Boolean)).filter(p=>p&&p.length<900000);
  if(!photos.length)continue;
  try{await sbFetch('/rest/v1/vehicles',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify({user_id:uid,username:currentUser().username,name:c.name,brand:c.brand,year:c.year,photo_url:JSON.stringify(photos),mods:c.mods||null,price:c.price||null})})}catch(e){}}}
const _showApp2=showApp;
showApp=function(){_showApp2();syncLocalVehicles()};
document.addEventListener('touchstart',e=>{if(e.target.id==='pub-img')window._touchX=e.touches[0].clientX},{passive:true});
document.addEventListener('touchend',e=>{if(e.target.id==='pub-img'&&window._touchX!=null){const dx=e.changedTouches[0].clientX-window._touchX;if(Math.abs(dx)>40)pubSlide(dx<0?1:-1);window._touchX=null}},{passive:true});
async function compressPhoto(src){return new Promise(res=>{const img=new Image();img.onload=()=>{const cv=document.createElement('canvas');const scale=Math.min(1,900/img.width);cv.width=img.width*scale;cv.height=img.height*scale;cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);res(cv.toDataURL('image/jpeg',.72))};img.onerror=()=>res(src);img.src=src})}
async function syncLocalVehicles2(){const uid=localStorage.getItem('velora_sb_uid');if(!uid||!sbToken())return;
 for(const c of store.data('vehicles',[])){
  const raw=(c.photos&&c.photos.length?c.photos:[c.photo].filter(Boolean));
  if(!raw.length)continue;
  const photos=[];for(const p of raw)photos.push(p.startsWith('data:')?await compressPhoto(p):p);
  try{await sbFetch('/rest/v1/vehicles?user_id=eq.'+uid+'&name=eq.'+encodeURIComponent(c.name),{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify({photo_url:JSON.stringify(photos),mods:c.mods||null,brand:c.brand,year:c.year})})}catch(e){}}}
const _showApp3=showApp;
showApp=function(){_showApp3();syncLocalVehicles2()};
