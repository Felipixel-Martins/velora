# Deploy gratuito da VELORA (sem domínio próprio)

## 1. GitHub (código + front-end)
1. Crie o repositório **velora** em https://github.com/Felipixel-Martins (público, para o GitHub Pages gratuito).
2. Suba este projeto:
   ```bash
   git init && git add . && git commit -m "VELORA: plataforma, back-end e automações"
   git branch -M main
   git remote add origin https://github.com/Felipixel-Martins/velora.git
   git push -u origin main
   ```
3. No repositório: **Settings → Pages → Source: GitHub Actions**.
4. Endereço gratuito: **https://felipixel-martins.github.io/velora/**

> GitHub Pages serve apenas arquivos estáticos. O back-end roda fora dele (passo 3).

## 2. Supabase (banco + autenticação + storage) — gratuito
1. Crie um projeto em https://supabase.com
2. Em **SQL Editor**, cole e execute `database/schema.sql`.
3. Copie a connection string em **Settings → Database** para `DATABASE_URL`.
4. Para o login Google: **Authentication → Providers → Google**, usando um Client ID criado no Google Cloud Console.

## 3. Render (API Node.js) — gratuito
1. Crie conta em https://render.com e conecte o GitHub.
2. **New → Blueprint**, selecione o repositório `velora` (ele lê o `render.yaml`).
3. Preencha `DATABASE_URL` e `GOOGLE_CLIENT_ID`.
4. A API ganha um subdomínio gratuito `https://velora-api.onrender.com`.
   Atenção: no plano gratuito o serviço hiberna após inatividade e a primeira chamada demora.

## Alternativa tudo-em-um
Migrar o front para Next.js e hospedar na **Vercel** (subdomínio `velora.vercel.app`) com o Supabase como banco/auth/storage. É o caminho recomendado quando sair do MVP.

## Domínio próprio depois
Quando comprar um domínio (ex.: `velora.com.br`), basta apontar o DNS para o GitHub Pages/Vercel e atualizar `CORS_ORIGIN` e as origens autorizadas do Google OAuth.
