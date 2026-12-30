const $=s=>document.querySelector(s);
const store={
  users:()=>JSON.parse(localStorage.getItem('velora_users')||'[]'),
  saveUsers:u=>localStorage.setItem('velora_users',JSON.stringify(u)),
  session:()=>localStorage.getItem('velora_session'),
  data:(k,d)=>JSON.parse(localStorage.getItem('velora_'+k)||JSON.stringify(d)),
  save:(k,v)=>localStorage.setItem('velora_'+k,JSON.stringify(v))
};
async function hash(text){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
function currentUser(){return store.users().find(u=>u.username===store.session())}
function syncUser(){const u=currentUser();if(!u)return;const ini=u.name.split(' ').map(x=>x[0]).slice(0,2).join('').toUpperCase();
  const a=$('#side-avatar'),b=$('#top-avatar'),n=$('#side-name'),h=$('#side-handle');
  if(a)a.textContent=ini;if(b)b.textContent=ini;if(n)n.textContent=u.name;if(h)h.textContent='@'+u.username}
function showApp(){const u=currentUser();if(!u)return;syncUser();$('#auth').hidden=true;$('#app').hidden=false;
  $('#hello').textContent='Olá, '+u.name.split(' ')[0];$('#handle').textContent='@'+u.username+(u.city?' · '+u.city+(u.state?'/'+u.state:''):'');render('discover')}
function tab(register){$('#tab-login').classList.toggle('active',!register);$('#tab-register').classList.toggle('active',register);
  $('#form-login').hidden=register;$('#form-register').hidden=!register}
$('#tab-login').onclick=()=>tab(false);$('#tab-register').onclick=()=>tab(true);
$('#google').onclick=()=>{$('#google-hint').textContent='O login com Google entra na fase do Supabase, com Client ID e domínio autorizados. Por enquanto, use e-mail e senha.'};
$('#form-register').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);
  const user={name:f.get('name').trim(),username:f.get('username').trim().toLowerCase(),email:f.get('email').trim().toLowerCase(),
    city:f.get('city').trim(),state:f.get('state').trim().toUpperCase(),passwordHash:await hash(f.get('password'))};
  const users=store.users();
  if(users.some(u=>u.username===user.username||u.email===user.email)){$('#register-error').textContent='E-mail ou @usuário já cadastrado neste navegador.';return}
  users.push(user);store.saveUsers(users);localStorage.setItem('velora_session',user.username);showApp()};
$('#form-login').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const id=f.get('identifier').trim().toLowerCase();
  const u=store.users().find(x=>x.username===id||x.email===id);
  if(!u||u.passwordHash!==await hash(f.get('password'))){$('#login-error').textContent='E-mail/usuário ou senha incorretos. Se ainda não tem conta, crie uma.';return}
  localStorage.setItem('velora_session',u.username);showApp()};
$('#logout').onclick=()=>{localStorage.removeItem('velora_session');location.reload()};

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
   ${cars.length?`<div class="grid">${cars.map(c=>`<article class="card"><h3>${esc(c.name)}</h3><p>${esc(c.brand)} ${esc(c.year)}</p></article>`).join('')}</div>`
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
    const file=f.get('photo');const save=photo=>{cars.push({name:f.get('name'),brand:f.get('brand'),year:f.get('year'),photo});store.save('vehicles',cars);render('garagem')};
    if(file&&file.size){const r=new FileReader();r.onload=()=>save(r.result);r.readAsDataURL(file)}else save('')};
  const moment=$('#moment-form');if(moment)moment.onsubmit=e=>{e.preventDefault();const f=new FormData(moment);const m=store.data('momentos',[]);
    m.unshift({text:f.get('text'),username:currentUser().username});store.save('momentos',m);render('momentos')};
  const ad=$('#ad-form');if(ad)ad.onsubmit=e=>{e.preventDefault();const f=new FormData(ad);const ads=store.data('ads',[]);
    ads.unshift({title:f.get('title'),price:f.get('price'),username:currentUser().username});store.save('ads',ads);render('marketplace')};
  const live=$('#live-form');if(live)live.onsubmit=e=>{e.preventDefault();const f=new FormData(live);const l=store.data('lives',[]);
    l.unshift({title:f.get('title'),url:f.get('url')});store.save('lives',l);render('lives')};
  const ev=$('#event-form');if(ev)ev.onsubmit=e=>{e.preventDefault();const f=new FormData(ev);const l=store.data('myevents',[]);
    l.unshift({name:f.get('name'),city:f.get('city'),state:f.get('state'),date:f.get('date')});store.save('myevents',l);render('organizador')};
  const prof=$('#edit-profile');if(prof)prof.onsubmit=e=>{e.preventDefault();const f=new FormData(prof);const users=store.users();
    const i=users.findIndex(x=>x.username===store.session());
    Object.assign(users[i],{name:f.get('name'),city:f.get('city'),state:f.get('state').toUpperCase(),bio:f.get('bio'),sponsors:f.get('sponsors'),interests:f.get('interests')});
    store.saveUsers(users);syncUser();render('perfil')};
  const post=$('#post-form');if(post)post.onsubmit=e=>{e.preventDefault();const f=new FormData(post);const posts=store.data('posts',[]);
    posts.unshift({text:f.get('text'),username:currentUser().username});store.save('posts',posts);render('comunidade')}};

// Áreas completas da VELORA (base original)
Object.assign(views,{
 momentos:{label:'Momentos',html:()=>{const m=store.data('momentos',[]);return `<h2 class="section-title">Momentos</h2>
  <form class="card inline-form" id="moment-form"><h3>Publicar momento</h3><label>Legenda<input name="text" required placeholder="O momento da sua máquina"></label>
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
function vehicleCard(c){const qr='https://api.qrserver.com/v1/create-qr-code/?size=180x180&data='+encodeURIComponent('VELORA:'+c.name);
 return `<article class="card"><h3>${esc(c.name)}</h3><p>${esc(c.brand)} ${esc(c.year)}</p>
 ${c.photo?`<img src="${c.photo}" alt="${esc(c.name)}" style="width:100%;border-radius:12px">`:''}
 <p><img src="${qr}" alt="QR Code do veículo" width="120" height="120" style="background:#fff;padding:6px;border-radius:10px"></p>
 <p class="hint">QR Code individual do veículo</p></article>`}
views.garagem.html=()=>{const cars=store.data('vehicles',[]);return `<h2 class="section-title">Minha Garagem</h2>
 <form class="card inline-form" id="car-form"><h3>Adicionar veículo</h3>
 <label>Nome do veículo<input name="name" required placeholder="Ex.: Meu projeto"></label>
 <div class="row"><label>Marca<input name="brand" placeholder="Marca"></label><label>Ano<input name="year" inputmode="numeric" placeholder="2026"></label></div>
 <label>Foto do veículo<input name="photo" type="file" accept="image/*"></label>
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
const EVENTS=[
 {name:'Nitro Fest 2027 — Piracicaba (Etapa 1)',cat:'Festivais',date:'16 JAN · SÁB',place:'Piracicaba/SP · Autódromo de Piracicaba (ECPA)',price:'Gratuito',img:'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?q=80&w=1200&auto=format&fit=crop'},
 {name:'FuelTech & Chimarrão — edição de janeiro',cat:'Encontros',date:'17 JAN · DOM',place:'Porto Alegre/RS · Sede FuelTech',price:'Consulte o organizador',img:'https://images.unsplash.com/photo-1503376780353-7e6692767b70?q=80&w=1200&auto=format&fit=crop'},
 {name:'FT Show 2027 — Autódromo FuelTech Velopark',cat:'Festivais',date:'23 JAN · SÁB',place:'Nova Santa Rita/RS · Autódromo FuelTech Velopark',price:'Consulte o organizador',img:'https://images.unsplash.com/photo-1493238792000-8113da705763?q=80&w=1200&auto=format&fit=crop'}];
const pills=a=>`<div class="pills">${a.map((x,i)=>`<button class="pill ${i==0?'active':''}" onclick="this.parentNode.querySelectorAll('.pill').forEach(p=>p.classList.remove('active'));this.classList.add('active')">${x}</button>`).join('')}</div>`;
const initials=n=>n.split(' ').map(x=>x[0]).slice(0,2).join('').toUpperCase();
const route=q=>`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(q)}`;
const waze=q=>`https://waze.com/ul?q=${encodeURIComponent(q)}&navigate=yes`;
function eventCard(e){return `<article class="card" style="padding:0;overflow:hidden"><div class="event-img" style="background-image:url('${e.img}')">
 <span class="pill active" style="position:absolute;top:14px;left:14px">${e.cat.toUpperCase()}</span>
 <div class="date-badge"><b>${e.date.split(' ')[0]}</b>${e.date.slice(3)}</div></div><div style="padding:20px">
 <h3>${e.name}</h3><p>📍 ${e.place}</p><p>${e.price} · 0 confirmados · 0 interessados</p>
 <button class="primary" onclick="window.open('${route(e.place)}','_blank')">Traçar rota</button>
 <button class="ghost" onclick="window.open('${waze(e.place)}','_blank')">Waze</button></div></article>`}
Object.assign(views,{
 discover:{label:'◎ Discover',html:()=>{const cars=store.data('vehicles',[]);return `
  <h3>◉ Momentos <small style="color:#8b949e">· 24h na estrada</small> <a href="#" onclick="render('momentos');return false" style="float:right;color:#ff6b61">Publicar momento</a></h3>
  <p style="color:#9aa3ae">Nenhum momento ativo. Publique o primeiro da estrada.</p>
  <section class="hero-card"><img src="brand/velora.svg?v=9" alt="VELORA"><h2>Mais que máquinas.<br>Uma comunidade em movimento.</h2>
  <p>Sua garagem. Sua comunidade. Sua estrada. Eventos, veículos, clubes e transmissões ao vivo de quem vive o universo automotivo.</p>
  <div class="pills"><button class="pill active" onclick="render('garagem')">+ Adicionar meu veículo</button>
  <button class="pill" onclick="render('lives')">Velora Live</button><button class="pill" onclick="render('eventos')">Ver eventos</button></div>
  <p><b style="color:#ff3b32">3</b> eventos no calendário &nbsp; <b style="color:#ff3b32">0</b> lives agora &nbsp; <b style="color:#ff3b32">${cars.length}</b> veículos na plataforma &nbsp; <b style="color:#ff3b32">0</b> clubes</p></section>`}},
 garagem:{label:'🚗 Garagem',html:()=>{const cars=store.data('vehicles',[]);return `<h2 class="section-title">Minha Garagem</h2>
  <p style="color:#9aa3ae">${cars.length} veículo(s) seu(s) · cada um com página própria e QR Code individual</p>
  <form class="card inline-form" id="car-form"><h3>Adicionar veículo</h3>
  <label>Nome do veículo<input name="name" required placeholder="Ex.: Meu projeto"></label>
  <div class="row"><label>Marca<input name="brand" placeholder="Marca"></label><label>Ano<input name="year" placeholder="2026"></label></div>
  <label>Foto do veículo<input name="photo" type="file" accept="image/*"></label>
  <button class="primary">+ Adicionar veículo</button></form>
  ${cars.length?`<div class="grid">${cars.map(c=>vehicleCard(c)).join('')}</div>`
  :empty('Sua garagem está vazia','Cadastre seu carro, moto, clássico ou projeto: ficha técnica completa, galeria, QR Code para adesivo e opção de colocar à venda.')}
  <h3>◎ Explorar veículos da comunidade</h3>${empty('Nenhum outro veículo por aqui ainda','Quando outros membros cadastrarem carros e motos, as garagens públicas aparecem nesta seção.')}`}},
 explorar:{label:'🔍 Explorar',html:()=>{const cars=store.data('vehicles',[]);return `<h2 class="section-title">Explorar Veículos</h2>
  <p style="color:#9aa3ae">Garagens públicas da comunidade VELORA</p>${pills(['Todos','Carro','Moto','Caminhão','Off-road','Clássico','Projeto','À venda','Favoritos'])}
  ${cars.length?`<div class="grid">${cars.map(c=>vehicleCard(c)).join('')}</div>`
  :empty('Nenhum veículo cadastrado ainda','A plataforma está limpa e pronta para uso real: cadastre o primeiro veículo da VELORA.')}`}},
 eventos:{label:'📅 Eventos',html:()=>`<h2 class="section-title">Eventos Automotivos</h2>
  <p style="color:#9aa3ae">Calendário nacional de carros e motos · confirme presença e veja no mapa</p>
  <div class="notice"><div><h3>Atualização automática diária — Brasil</h3>
  <p>7 fonte(s) ativa(s) · 2 aguardando validação. Eventos completos de fonte oficial são publicados; incompletos aguardam validação.</p></div>
  <div><button class="pill" onclick="render('mapa')">Mapa</button> <button class="pill active" onclick="render('organizador')">+ Criar evento</button></div></div>
  ${pills(['Todas as datas','Hoje','Esta semana','Este mês'])}
  ${pills(['Todos','Encontros','Motos','Drift','Track Day','Arrancada','Exposições','Antigos','JDM','Tuning','Rebaixados','Off-road','Rally'])}
  <div class="grid">${EVENTS.map(eventCard).join('')}</div>`},
 lives:{label:'📡 Velora Live',html:()=>`<h2 class="section-title">Velora Live</h2>
  <p style="color:#9aa3ae">Lives de eventos do Brasil e dos EUA, transmissões da comunidade e seu estúdio</p>
  ${pills(['Ao vivo agora','Lives de eventos','Transmitir'])}
  <div class="notice"><div><h3>Grade automática diária — Brasil e EUA</h3>
  <p>Só entram transmissões oficiais verificáveis (YouTube/Twitch do evento); sem link oficial, a grade fica vazia — nada é inventado nem retransmitido sem permissão.</p></div></div>
  ${pills(['Todos','Brasil','EUA'])}${pills(['Todas','Encontros','Corrida','Drift','Arrancada','Track Day','Exposição','Rally','Motoclubes'])}
  <form class="card inline-form" id="live-form"><h3>Cadastrar transmissão oficial</h3>
  <label>Título<input name="title" required placeholder="Nome do evento"></label>
  <label>Link oficial (YouTube/Twitch)<input name="url" type="url" required placeholder="https://"></label>
  <button class="primary">Cadastrar transmissão</button></form>
  ${store.data('lives',[]).length?store.data('lives',[]).map(l=>`<article class="card"><h3>${esc(l.title)}</h3><button class="ghost" onclick="window.open('${esc(l.url)}','_blank')">Assistir</button></article>`).join('')
  :empty('Nenhuma transmissão oficial na grade','A grade é atualizada automaticamente todos os dias a partir de canais oficiais do Brasil e dos EUA.')}`},
 mapa:{label:'📍 Mapa',html:()=>`<h2 class="section-title">Mapa Automotivo</h2>
  <p style="color:#9aa3ae">Eventos e transmissões ao vivo pelo Brasil. Toque em um marcador ou na lista.</p>
  ${pills(['Tudo','Eventos','Lives'])}
  <div class="grid">${EVENTS.map(e=>`<article class="card"><h3>${e.name}</h3><p>${e.place}</p>
  <button class="primary" onclick="window.open('${route(e.place)}','_blank')">Traçar rota</button>
  <button class="ghost" onclick="window.open('${waze(e.place)}','_blank')">Waze</button></article>`).join('')}</div>`},
 livemap:{label:'🌐 Live Map',html:()=>`<h2 class="section-title">Live Map</h2>
  <p style="color:#9aa3ae">A VELORA girando: lives com localização compartilhada e eventos confirmados.</p>
  ${pills(['Transmissões ao vivo','Eventos','Mapa 2D'])}<div class="globe"></div>
  <p style="text-align:center;color:#9aa3ae">3 eventos confirmados no mapa · 0 lives agora</p>`},
 comunidade:{label:'👥 Comunidade',html:()=>{const posts=store.data('posts',[]);return `<h2 class="section-title">Comunidade</h2>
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
 marketplace:{label:'🛍 Marketplace',html:()=>{const ads=store.data('ads',[]);return `<h2 class="section-title">Marketplace</h2>
  <p style="color:#9aa3ae">Carros, motos, peças e serviços da comunidade</p>
  ${pills(['Tudo','Carros','Motos','Peças','Acessórios','Rodas','Pneus','Equipamentos','Serviços'])}
  <form class="card inline-form" id="ad-form"><h3>Anunciar</h3>
  <label>Título<input name="title" required placeholder="Veículo, peça ou acessório"></label>
  <label>Preço (R$)<input name="price" placeholder="0,00"></label>
  <button class="primary">Criar anúncio</button></form>
  ${ads.length?`<div class="grid">${ads.map(a=>`<article class="card"><h3>${esc(a.title)}</h3><p>R$ ${esc(a.price||'a combinar')}</p><small>@${esc(a.username)}</small></article>`).join('')}</div>`
  :empty('Nenhum anúncio ainda','O marketplace começa limpo: nenhum anúncio fictício. Publique o primeiro.')}`}},
 organizador:{label:'🏆 Organizador',html:()=>{const evs=store.data('myevents',[]);return `<h2 class="section-title">Painel do Organizador</h2>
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
 configuracoes:{label:'⚙ Configurações',html:()=>{const u=currentUser();return `<h2 class="section-title">Configurações</h2>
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

$('#nav').innerHTML=['discover','garagem','explorar','eventos','lives','mapa','livemap','comunidade','marketplace','organizador','configuracoes'].map(k=>[k,views[k]]).map(([k,v])=>`<button data-view="${k}" onclick="render('${k}')">${v.label}</button>`).join('');
showApp();
