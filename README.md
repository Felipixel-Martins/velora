<div align="center">

<img src="public/brand/velora.svg" alt="VELORA — The Automotive Universe" width="520">

# VELORA

### The Automotive Universe

**Mais que máquinas. Uma comunidade em movimento.**

Plataforma automotiva para carros e motos: garagem virtual com QR Code,
eventos com rota automática, lives de eventos do Brasil e dos EUA,
comunidade, marketplace e mapa — em uma experiência dark premium,
responsiva e feita para quem vive o universo automotivo.

</div>

---

## Sumário

- [Visão](#visão)
- [Princípios do produto](#princípios-do-produto)
- [Funcionalidades](#funcionalidades)
- [Automações](#automações)
- [Arquitetura](#arquitetura)
- [Stack](#stack)
- [Estrutura do repositório](#estrutura-do-repositório)
- [Como rodar localmente](#como-rodar-localmente)
- [Variáveis de ambiente](#variáveis-de-ambiente)
- [API](#api)
- [Banco de dados](#banco-de-dados)
- [Deploy gratuito](#deploy-gratuito-sem-domínio-próprio)
- [Segurança e LGPD](#segurança-e-lgpd)
- [Roadmap](#roadmap)
- [Status atual](#status-atual)
- [Autor](#autor)

---

## Visão

A VELORA não é um marketplace genérico, nem uma rede social comum, nem um
simples calendário de eventos. É um ecossistema para proprietários e
entusiastas de carros e motos:

- apresentarem seus veículos em uma **garagem virtual** com ficha técnica,
  banco de imagens e **QR Code individual**;
- descobrirem **eventos automotivos em todo o Brasil**, com rota traçada
  automaticamente até o local;
- acompanharem **lives de eventos** do Brasil e dos EUA — encontros,
  corridas, drift, arrancada e muito mais;
- participarem de uma **comunidade** de clubes, organizadores e
  entusiastas;
- comprarem e venderem veículos, peças e acessórios no **marketplace**.

O produto nasce no Brasil, com arquitetura preparada para expansão
internacional.

## Princípios do produto

1. **Nada fake.** Sem eventos inventados, transmissões simuladas,
   estatísticas infladas ou conteúdo de demonstração apresentado como real.
   A plataforma começa limpa e só mostra o que usuários reais criam e o que
   fontes verificáveis confirmam.
2. **Transparência.** Integrações que dependem de credenciais ou
   infraestrutura externa são documentadas como tal — nunca simuladas.
3. **Sem botões mortos.** Toda ação da interface funciona ou explica
   honestamente o que falta para funcionar.
4. **Privacidade primeiro.** Localização só com consentimento, dados
   pessoais tratados conforme a LGPD.
5. **Premium de verdade.** Visual automobilístico dark, com identidade
   própria em preto, vermelho racing e cromo.

## Funcionalidades

### Conta e perfil
- Cadastro completo com validações em tempo real, disponibilidade de
  `@usuário` e e-mail e medidor de força de senha
- Login com e-mail/usuário e senha (hash com salt, nunca texto puro)
- Login com Google (OAuth) preparado — ativação depende de Client ID e
  domínio autorizado
- Onboarding com primeiro veículo opcional
- Perfil com capa, avatar, selos, patrocinadores e abas
- Termos de uso e política de privacidade (LGPD) dentro da plataforma

### Minha Garagem
- Cadastro de veículos em etapas, com ficha técnica completa
- **Banco de imagens por carro**, com foto de capa e lightbox
- **QR Code individual** por veículo (token aleatório, não sequencial),
  com download em PNG/SVG, regeneração e revogação
- Visibilidade pública, para seguidores ou privada
- Marcar veículo como à venda

### Eventos
- Calendário de eventos automotivos no Brasil, com filtros por UF, cidade,
  categoria e data
- **Traçar rota** automática até o evento no Google Maps ou Waze
- Confirmação de presença (RSVP)
- Atualização automática a partir de fontes públicas brasileiras, com
  deduplicação, link da fonte, data de verificação e **fila de revisão**
  antes de publicar qualquer evento incompleto

### Velora Live
- Área organizada de **lives de eventos** com opções **Brasil e EUA**,
  por categoria: encontros, corridas, drift, arrancada etc.
- Só transmissões oficiais verificáveis, com link real
- Estúdio para transmitir, sala com chat e mapa da rota
- Transmissão de vídeo para outros usuários via LiveKit/WebRTC na fase de
  infraestrutura

### Comunidade e Momentos
- Publicações, enquetes e clubes em círculos
- **Momentos**: histórias de 24 horas com visualizador em tela cheia e
  identidade própria, sem copiar outras redes
- Mensagens e notificações

### Marketplace
- Anúncios de veículos, peças e acessórios, com categoria, preço, cidade
  e status (disponível, reservado, vendido)

### Administração
- Painel do organizador e painel administrativo
- Moderação, fontes de eventos e fila de revisão
- Central de Automações com status e frequência reais
- Seção de lançamento com checklist, variáveis e passos de deploy

## Automações

| Automação | Como funciona |
|---|---|
| Atualização de eventos | Verificação diária das fontes brasileiras cadastradas; eventos novos ou alterados passam por deduplicação e fila de revisão antes de publicar |
| Grade de lives | Verificação diária das transmissões oficiais de eventos (BR/EUA) |
| Rota até o evento | Destino gerado automaticamente a partir do endereço/coordenadas do evento (Google Maps/Waze) |
| Momentos | Expiração automática após 24 horas |
| Lembretes | Notificações conforme as preferências de cada usuário |

> Atualização em tempo real absoluto depende de APIs/parcerias com os
> organizadores dos eventos. Sem isso, a atualização é diária e sempre
> mostra a fonte e a data da última verificação.

## Arquitetura

```mermaid
flowchart LR
    U[Usuário] --> F[Front-end<br/>GitHub Pages]
    F --> A[API Node.js / Express<br/>Render]
    A --> D[(PostgreSQL<br/>Supabase)]
    A --> S[Storage de mídia<br/>Supabase]
    A --> G[Google OAuth]
    A -. fase seguinte .-> L[LiveKit / WebRTC]
    C[Rotina diária] --> A
```

- **Front-end estático** publicado no GitHub Pages, com subdomínio gratuito
- **API Node.js/Express** com autenticação JWT, rate limit e validação
- **PostgreSQL** com schema completo em [`database/schema.sql`](database/schema.sql)
- **Supabase** para banco, autenticação e storage no plano gratuito

## Stack

- HTML, CSS e JavaScript
- React / Next.js (evolução do front-end)
- Node.js + Express
- PostgreSQL
- JWT + bcrypt
- Google Identity Services (OAuth)
- GitHub Actions (CI + deploy do GitHub Pages)
- Render (API) e Supabase (banco/auth/storage)

## Estrutura do repositório

```text
velora/
├── public/                 # Front-end estático (GitHub Pages)
│   ├── brand/              # Logos oficiais VELORA
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── backend/                # API Node.js + Express
│   ├── package.json
│   └── src/
│       ├── index.js        # Rotas, autenticação e CRUD
│       └── db.js           # Conexão PostgreSQL
├── database/
│   └── schema.sql          # Schema completo do PostgreSQL
├── docs/
│   ├── ARQUITETURA.md
│   └── DEPLOY-GRATUITO.md
├── .github/workflows/
│   ├── ci.yml              # Verificação do back-end
│   └── pages.yml           # Deploy do GitHub Pages
├── docker-compose.yml      # PostgreSQL local
├── render.yaml             # Blueprint da API no Render
├── .env.example            # Variáveis de ambiente (modelo)
└── README.md
```

## Como rodar localmente

Pré-requisitos: Node.js 20+, Docker (para o banco local) e Git.

```bash
# 1. Clone o repositório
git clone https://github.com/Felipixel-Martins/velora.git
cd velora

# 2. Configure as variáveis de ambiente
cp .env.example .env   # edite os valores

# 3. Suba o PostgreSQL local
docker compose up -d

# 4. Aplique o schema
psql "$DATABASE_URL" -f database/schema.sql

# 5. Instale e rode a API
cd backend
npm install
npm run dev
```

A API sobe em `http://localhost:3333`. Verifique com:

```bash
curl http://localhost:3333/health
```

O front-end estático fica em `public/` e pode ser servido por qualquer
servidor de arquivos estáticos.

## Variáveis de ambiente

Modelo completo em [`.env.example`](.env.example). Nunca commite o `.env`
real.

| Variável | Para quê |
|---|---|
| `PORT` | Porta da API (padrão `3333`) |
| `CORS_ORIGIN` | Origens autorizadas do front-end |
| `JWT_SECRET` | Segredo de assinatura dos tokens de sessão |
| `DATABASE_URL` | Conexão PostgreSQL (local ou Supabase) |
| `SUPABASE_URL` / `SUPABASE_ANON_KEY` | Projeto Supabase |
| `GOOGLE_CLIENT_ID` | Login com Google (OAuth) |
| `LIVEKIT_URL` / `LIVEKIT_API_KEY` / `LIVEKIT_API_SECRET` | Transmissão para outros usuários (fase seguinte) |
| `SMTP_*` / `MAIL_FROM` | E-mail transacional (recuperação de senha) |

## API

Autenticação por `Authorization: Bearer <token>` nas rotas protegidas.

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/health` | Status da API |
| `POST` | `/auth/register` | Cadastro de usuário |
| `POST` | `/auth/login` | Login com e-mail/usuário e senha |
| `POST` | `/auth/google` | Login com Google (ID token) |
| `GET` | `/me` | Perfil do usuário autenticado |
| `GET/POST/DELETE` | `/vehicles` | Veículos do dono |
| `GET/POST/DELETE` | `/events` | Eventos do dono |
| `GET/POST/DELETE` | `/posts` | Publicações do dono |
| `GET/POST/DELETE` | `/listings` | Anúncios do dono |
| `GET` | `/public/vehicles` | Veículos públicos |
| `GET` | `/public/events` | Eventos publicados |
| `GET` | `/public/listings` | Anúncios disponíveis |

## Banco de dados

O schema em [`database/schema.sql`](database/schema.sql) cobre:

- `users` — contas, perfis e login Google
- `vehicles` + `vehicle_photos` — garagem, banco de imagens e QR token
- `events` + `event_rsvps` — eventos, fonte, status de validação e presença
- `posts`, `moments` — comunidade e histórias de 24 horas
- `listings` — marketplace
- `event_lives` — grade de lives de eventos (BR/EUA)
- `notifications` — notificações por usuário

## Deploy gratuito (sem domínio próprio)

| Peça | Serviço | Endereço gratuito |
|---|---|---|
| Front-end | GitHub Pages | `https://felipixel-martins.github.io/velora/` |
| API | Render (free) | `https://velora-api.onrender.com` |
| Banco/Auth/Storage | Supabase (free) | `https://<projeto>.supabase.co` |

Passo a passo completo em [`docs/DEPLOY-GRATUITO.md`](docs/DEPLOY-GRATUITO.md).

> O GitHub Pages serve apenas arquivos estáticos — por isso a API roda
> fora dele. No plano gratuito do Render, o serviço hiberna após
> inatividade e a primeira chamada demora um pouco. Quando houver domínio
> próprio, basta apontar o DNS e atualizar `CORS_ORIGIN` e as origens
> autorizadas do Google OAuth.

## Segurança e LGPD

- Senhas apenas como hash com salt (bcrypt); tokens de sessão assinados
- Rate limit nas rotas de autenticação e cabeçalhos de segurança (Helmet)
- Validação de entrada com Zod em todas as rotas de escrita
- Localização somente com consentimento explícito do usuário
- Segredos fora do repositório: tudo via variáveis de ambiente
- Termos de uso e política de privacidade dentro da plataforma

## Roadmap

- [x] Identidade VELORA e logos oficiais aplicados
- [x] Login/cadastro por usuário, com contas isoladas
- [x] Garagem com QR Code e banco de imagens por carro
- [x] Eventos com rota automática e atualização diária por fontes
- [x] Lives de eventos Brasil/EUA organizadas por categoria
- [x] Momentos, comunidade, marketplace, mensagens e notificações
- [x] Central de Automações e checklist de lançamento
- [x] Remoção de todo conteúdo fake/demonstração
- [ ] Publicação no GitHub Pages + API no Render + Supabase
- [ ] Login Google ativo com domínio autorizado
- [ ] Upload de fotos/vídeos com storage em nuvem
- [ ] Transmissão para outros usuários (LiveKit/WebRTC) com chat e GPS
- [ ] Verificação de e-mail, recuperação por e-mail e push
- [ ] Parcerias/APIs de organizadores para eventos em tempo real
- [ ] Domínio próprio

## Status atual

Projeto em desenvolvimento ativo. A interface completa da plataforma roda
no ambiente de construção do autor; este repositório concentra a base de
produção: front-end estático, API, banco de dados, automações documentadas
e o caminho de deploy gratuito. Itens que dependem de contas e credenciais
externas (Google OAuth, LiveKit, e-mail transacional, push) estão
documentados e aguardam ativação — nenhum deles é simulado.

## Autor

**Felipe Martins** — estudante de Análise e Desenvolvimento de Sistemas
(UNIVALI) e desenvolvedor de sites.

- GitHub: [@Felipixel-Martins](https://github.com/Felipixel-Martins)

---

<div align="center">

**VELORA — The Automotive Universe**

*Sua garagem. Sua comunidade. Sua estrada.*

</div>

## Atualização — 31/12/2026

- Supabase gratuito ligado à versão pública: contas, perfis e Momentos na nuvem.
- Momentos estilo stories: foto/vídeo até 60 segundos, 24 horas, entre contas.
- Editor em tela cheia 9:16: arrastar e zoom na imagem, texto arrastável com tamanho, fonte, cor e emojis, efeitos e legenda sobre a mídia.
- Menu do Momento: editar legenda, excluir, salvar e visualizações (quem viu, com horário), com tabela `moment_views`.
- Responsividade auditada para celular, tablet e PC, incluindo login e todas as seções.
- Música nos Momentos e login Google seguem como próximas fases documentadas.
- Endereço oficial gratuito: https://velorabrasil.vercel.app (Vercel, publica sozinho a cada push no GitHub).

## Atualização completa — 31/12/2026

### Endereço oficial
- Site público gratuito: https://velorabrasil.vercel.app (Vercel Hobby, publica sozinho a cada push no GitHub)
- GitHub Pages continua como espelho: https://felipixel-martins.github.io/velora/

### Contas e nuvem (Supabase gratuito)
- Cadastro/login reais, perfis, Momentos e visualizações na nuvem
- Garagem na nuvem: tabela `vehicles`, com ficha pública do veículo
- Editor de Momentos em tela cheia 9:16: arrastar, zoom, texto, fontes, cores, emojis, efeitos, menu •••, editar/excluir/salvar e visualizações

### Eventos, mapa e lives
- Eventos reais Brasil e EUA (drift, arrancada, JDM, encontros), com botão oficial, Traçar rota e Waze
- Interruptor Brasil/EUA em Eventos e no Mapa Automotivo
- Lives automáticas ao vivo via YouTube Data API
- Estúdio de live profissional: título, cidade, local, mini mapa do trajeto, câmera frontal/traseira, microfone, chat da sala, espectadores e encerrar live
- Transmissão real entre usuários via LiveKit Cloud gratuito, com token gerado em `/api/livekit-token` e chaves guardadas nas variáveis da Vercel
- Link do YouTube/Twitch colado no estúdio roda embutido dentro da VELORA

### QR Code
- Usuário escolhe destino: perfil ou veículo específico
- Cartão oficial VELORA para baixar e imprimir, com QR real
- Quem escaneia vê ficha, fotos, modificações e venda sem login; conta só para interagir ou navegar
- Editar/excluir carro e moto na garagem

### Próximas fases
- Login Google, detecção automática de live do canal do usuário, música licenciada nos Momentos, domínio próprio e revisão jurídica/LGPD

### Regra permanente — eventos e lives reais
Sempre que atualizar eventos ou lives, buscar na fonte oficial: localização real, data e horário reais, imagem e capa reais do evento/transmissão. Nada inventado; sem fonte verificável, não publicar como confirmado.
