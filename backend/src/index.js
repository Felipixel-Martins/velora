require("dotenv").config({ path: require("path").join(__dirname, "../../.env") });
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const rateLimit = require("express-rate-limit");
const { z } = require("zod");
const { OAuth2Client } = require("google-auth-library");
const { query } = require("./db");

const app = express();
app.use(helmet());
app.use(express.json({ limit: "2mb" }));
const origins = (process.env.CORS_ORIGIN || "http://localhost:5500").split(",").map((s) => s.trim());
app.use(cors({ origin: origins, credentials: true }));
app.use("/auth", rateLimit({ windowMs: 15 * 60 * 1000, max: 60 }));

const sign = (user) => jwt.sign({ sub: user.id, username: user.username }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "7d" });
const publicUser = (u) => ({ id: u.id, name: u.name, username: u.username, email: u.email, city: u.city, state: u.state, profileType: u.profile_type, avatarUrl: u.avatar_url });

function auth(req, res, next) {
  const token = (req.headers.authorization || "").replace("Bearer ", "");
  if (!token) return res.status(401).json({ error: "Não autenticado" });
  try { req.user = jwt.verify(token, process.env.JWT_SECRET); next(); }
  catch { return res.status(401).json({ error: "Sessão inválida ou expirada" }); }
}
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

app.get("/health", (_req, res) => res.json({ ok: true, service: "velora-api", time: new Date().toISOString() }));

const registerSchema = z.object({
  name: z.string().min(2), username: z.string().min(3).regex(/^[a-z0-9_.]+$/i),
  email: z.string().email(), password: z.string().min(8),
  city: z.string().optional(), state: z.string().length(2).optional(),
  profileType: z.enum(["proprietario", "entusiasta", "organizador", "clube", "oficina"]).default("entusiasta"),
});

app.post("/auth/register", wrap(async (req, res) => {
  const data = registerSchema.parse(req.body);
  const hash = await bcrypt.hash(data.password, 12);
  const { rows } = await query(
    `insert into users (name, username, email, password_hash, city, state, profile_type)
     values ($1,$2,lower($3),$4,$5,$6,$7) returning *`,
    [data.name, data.username, data.email, hash, data.city || null, data.state || null, data.profileType]);
  res.status(201).json({ token: sign(rows[0]), user: publicUser(rows[0]) });
}));

app.post("/auth/login", wrap(async (req, res) => {
  const { identifier, password } = z.object({ identifier: z.string().min(3), password: z.string().min(1) }).parse(req.body);
  const { rows } = await query("select * from users where lower(email)=lower($1) or lower(username)=lower($1) limit 1", [identifier]);
  const user = rows[0];
  if (!user || !user.password_hash || !(await bcrypt.compare(password, user.password_hash)))
    return res.status(401).json({ error: "E-mail/usuário ou senha incorretos" });
  res.json({ token: sign(user), user: publicUser(user) });
}));

// Login com Google: o front envia o ID token do Google Identity Services.
app.post("/auth/google", wrap(async (req, res) => {
  if (!process.env.GOOGLE_CLIENT_ID) return res.status(501).json({ error: "Google OAuth ainda não configurado (GOOGLE_CLIENT_ID)" });
  const { idToken } = z.object({ idToken: z.string().min(10) }).parse(req.body);
  const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
  const ticket = await client.verifyIdToken({ idToken, audience: process.env.GOOGLE_CLIENT_ID });
  const p = ticket.getPayload();
  let { rows } = await query("select * from users where google_sub=$1 or lower(email)=lower($2) limit 1", [p.sub, p.email]);
  if (!rows[0]) {
    const username = p.email.split("@")[0].replace(/[^a-z0-9_.]/gi, "").toLowerCase();
    ({ rows } = await query(
      "insert into users (name, username, email, google_sub, avatar_url, email_verified_at) values ($1,$2,lower($3),$4,$5,now()) returning *",
      [p.name || username, username, p.email, p.sub, p.picture || null]));
  }
  res.json({ token: sign(rows[0]), user: publicUser(rows[0]) });
}));

app.get("/me", auth, wrap(async (req, res) => {
  const { rows } = await query("select * from users where id=$1", [req.user.sub]);
  if (!rows[0]) return res.status(404).json({ error: "Usuário não encontrado" });
  res.json(publicUser(rows[0]));
}));

// CRUD genérico autenticado para os recursos principais do dono.
function ownerCrud(path, table, fields) {
  app.get(path, auth, wrap(async (req, res) => {
    const { rows } = await query(`select * from ${table} where owner_id=$1 order by created_at desc`, [req.user.sub]);
    res.json(rows);
  }));
  app.post(path, auth, wrap(async (req, res) => {
    const cols = fields.filter((f) => req.body[f] !== undefined);
    const values = cols.map((f) => req.body[f]);
    const placeholders = cols.map((_, i) => `$${i + 2}`).join(",");
    const { rows } = await query(
      `insert into ${table} (owner_id${cols.length ? "," + cols.join(",") : ""}) values ($1${cols.length ? "," + placeholders : ""}) returning *`,
      [req.user.sub, ...values]);
    res.status(201).json(rows[0]);
  }));
  app.delete(`${path}/:id`, auth, wrap(async (req, res) => {
    const { rowCount } = await query(`delete from ${table} where id=$1 and owner_id=$2`, [req.params.id, req.user.sub]);
    res.status(rowCount ? 204 : 404).end();
  }));
}
ownerCrud("/vehicles", "vehicles", ["name","brand","model","version","year_made","year_model","category","color","fuel","transmission","km","engine","power_hp","torque_nm","visibility","for_sale","price_cents","description","cover_url"]);
ownerCrud("/events", "events", ["title","description","category","cover_url","city","state","address","latitude","longitude","starts_at","ends_at","is_free","price_cents","ticket_url","rules"]);
ownerCrud("/posts", "posts", ["text","image_url","vehicle_id","city","state"]);
ownerCrud("/listings", "listings", ["title","description","category","price_cents","city","state","cover_url","status"]);

// Catálogo público (somente leitura)
for (const [path, table, where] of [
  ["/public/vehicles", "vehicles", "visibility='publico'"],
  ["/public/events", "events", "status='publicado'"],
  ["/public/listings", "listings", "status='disponivel'"],
]) {
  app.get(path, wrap(async (_req, res) => {
    const { rows } = await query(`select * from ${table} where ${where} order by created_at desc limit 100`);
    res.json(rows);
  }));
}

app.use((err, _req, res, _next) => {
  if (err.name === "ZodError") return res.status(422).json({ error: "Dados inválidos", details: err.errors });
  if (err.code === "23505") return res.status(409).json({ error: "E-mail ou usuário já cadastrado" });
  console.error(err);
  res.status(500).json({ error: "Erro interno" });
});

const port = process.env.PORT || 3333;
app.listen(port, () => console.log(`VELORA API em http://localhost:${port}`));
