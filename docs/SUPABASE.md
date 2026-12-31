# Ligar o Supabase gratuito na VELORA

1. Crie conta em supabase.com (pode entrar com o GitHub).
2. New project: nome `velora`, região South America (São Paulo), plano Free.
   Guarde a senha do banco que você criar — ela não vai para o site.
3. No projeto, abra **SQL Editor**, cole o conteúdo de `database/supabase.sql` e clique **Run**.
4. Em **Authentication → Providers → Email**, deixe habilitado.
   Para testar rápido, desative "Confirm email" no começo.
5. Em **Project Settings → API**, copie:
   - **Project URL** (https://xxxx.supabase.co)
   - **anon public key** (chave pública do navegador, protegida pelas regras RLS)
   Nunca compartilhe a `service_role` key.
6. Envie URL + anon key para conectar o front-end. Depois disso, contas,
   perfis e Momentos passam a circular entre usuários e aparelhos.
