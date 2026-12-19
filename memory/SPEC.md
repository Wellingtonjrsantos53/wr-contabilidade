# WR Contabilidade — site + admin login
- Static site: frontend/public/wr/index.html (institutional site w/ content-editor dialog, local drafts + "Baixar site atualizado"); frontend/public/wr/portal-admissional.html (ticket portal; admin view via ?visao=administrador).
- React app: /admin/login (AdminLogin.tsx). Any other React route redirects to /wr/index.html; /admin -> /admin/login.
- Auth: single admin, cookie session (httpOnly `wr_admin_session`, JWT HS256, 12h, secure). Admin upserted at backend startup from env ADMIN_USERNAME/ADMIN_PASSWORD (stored as pbkdf2 hash in `admins`). Lockout: 5 failed attempts / 15 min per username (`login_attempts`, TTL).
- API: POST /api/auth/login {username,password} -> {username} | 401 | 429; GET /api/auth/me -> {username} | 401; POST /api/auth/logout.
- Flows: footer "Área do administrador" -> if session open panel else /admin/login?next=/wr/index.html?admin=1 -> after login panel opens. Panel has "Sair" (data-testid admin-logout-button). Portal ?visao=administrador requires session, else redirects to login; "Sair" button portal-admin-logout-button.

## Clientes (Área do cliente)
- Admin panel (index.html dialog) has "Usuários" tab (#users-tab, data-testid admin-users-tab): create/edit (incl. new password)/activate-deactivate/delete clients. Fields: name*, cnpj, email, phone, username* (3+), password* (6+; optional on edit).
- API (admin cookie required): GET/POST /api/admin/clients, PATCH/DELETE /api/admin/clients/{id}. Duplicate username -> 409.
- Client login: React /cliente/login -> POST /api/client/login (cookie `wr_client_session`, role client); inactive -> 403; GET /api/client/me (401 if deleted/inactive); POST /api/client/logout.
- Portal /wr/portal-admissional.html (client view) requires client session else redirects to /cliente/login?next=...; shows "Olá, {name}" + Sair (client-logout-button). Admin view ?visao=administrador still requires admin session.
- Tickets remain browser-localStorage (not per-client yet).
