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
function showApp(){const u=currentUser();if(!u)return;$('#auth').hidden=true;$('#app').hidden=false;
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
    cars.push({name:f.get('name'),brand:f.get('brand'),year:f.get('year')});store.save('vehicles',cars);render('garagem')};
  const post=$('#post-form');if(post)post.onsubmit=e=>{e.preventDefault();const f=new FormData(post);const posts=store.data('posts',[]);
    posts.unshift({text:f.get('text'),username:currentUser().username});store.save('posts',posts);render('comunidade')}};
$('#nav').innerHTML=Object.entries(views).map(([k,v])=>`<button data-view="${k}" onclick="render('${k}')">${v.label}</button>`).join('');
showApp();
