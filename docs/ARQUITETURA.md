# Arquitetura VELORA

## Hoje (este repositório)
- `public/` — front-end estático publicado no GitHub Pages.
- `backend/` — API Node.js/Express: cadastro, login e-mail/senha (bcrypt + JWT), login Google (verificação de ID token), CRUD do dono (veículos, eventos, posts, anúncios) e catálogo público.
- `database/schema.sql` — PostgreSQL: usuários, veículos + fotos + QR token, eventos + RSVP, posts, anúncios, Momentos (24h), lives de eventos, notificações.

## Automações
- Verificação diária de fontes brasileiras de eventos e da grade de lives de eventos (BR/EUA), com fila de revisão e deduplicação antes de publicar. Tempo real absoluto exige API/parceria dos organizadores.
- Rota automática até o evento via Google Maps/Waze a partir do endereço/coordenadas.
- Momentos expiram em 24h; lembretes de eventos e notificações por preferência do usuário.

## Próximas fases
1. Supabase Auth + Storage (upload de fotos/vídeos) e verificação de e-mail.
2. LiveKit/WebRTC para transmissão de vídeo a outros usuários, com chat e GPS.
3. Ingestão de eventos com fontes autorizadas e moderação.
4. Push, e-mail transacional, termos/LGPD revisados e domínio próprio.
