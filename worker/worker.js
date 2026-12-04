/**
 * «Учебное пространство» — единая кухня (API) для сайта и приложения.
 * Cloudflare Worker: D1 (карточки) + R2 (аудио) + статика сайта (ASSETS).
 * Портирован из Express (artifacts/api-server) один в один, без зависимостей.
 */

// ─────────────────────────── Утилиты ───────────────────────────

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...extraHeaders },
  });
}

function corsHeaders(request) {
  const origin = request.headers.get("Origin");
  const headers = {
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Authorization, Content-Type, X-Client-User-Id",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
  if (origin) {
    // Как в оригинале: cors({ credentials: true, origin: true })
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Credentials"] = "true";
  } else {
    headers["Access-Control-Allow-Origin"] = "*";
  }
  return headers;
}

function b64UrlToJson(s) {
  try {
    const b = s.replace(/-/g, "+").replace(/_/g, "/");
    const padded = b + "=".repeat((4 - (b.length % 4)) % 4);
    return JSON.parse(atob(padded));
  } catch {
    return null;
  }
}

function b64UrlToBytes(s) {
  const b = s.replace(/-/g, "+").replace(/_/g, "/");
  const padded = b + "=".repeat((4 - (b.length % 4)) % 4);
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function bytesToB64(bytes) {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

// Postgres-массив (строкой "{a,b}" или JSON-массивом) -> JSON-строка для D1
function pgArrayToJson(v) {
  if (Array.isArray(v)) return JSON.stringify(v);
  if (typeof v !== "string") return "[]";
  const s = v.trim();
  if (!s) return "[]";
  if (s.startsWith("[")) {
    try {
      const parsed = JSON.parse(s);
      return Array.isArray(parsed) ? JSON.stringify(parsed) : "[]";
    } catch { return "[]"; }
  }
  if (s.startsWith("{") && s.endsWith("}")) {
    const inner = s.slice(1, -1);
    if (!inner.trim()) return "[]";
    const items = [];
    let cur = "";
    let inQ = false;
    for (let i = 0; i < inner.length; i++) {
      const ch = inner[i];
      if (inQ) {
        if (ch === "\\") { cur += inner[i + 1] ?? ""; i++; continue; }
        if (ch === '"') { inQ = false; continue; }
        cur += ch; continue;
      }
      if (ch === '"') { inQ = true; continue; }
      if (ch === ",") { items.push(cur); cur = ""; continue; }
      cur += ch;
    }
    items.push(cur);
    return JSON.stringify(items);
  }
  return "[]";
}

// ─────────────────── Проверка Clerk-токена (RS256 + JWKS) ───────────────────

function clerkFrontApi(publishableKey) {
  if (typeof publishableKey !== "string" || !/^pk_(test|live)_/.test(publishableKey)) return null;
  const body = publishableKey.replace(/^pk_(test|live)_/, "").split("$")[0];
  const parsed = b64UrlToJson(body);
  if (!parsed || typeof parsed !== "object") return null;
  if (typeof parsed.frontendApi === "string") return parsed.frontendApi;
  if (typeof parsed.instance === "string") return "https://" + parsed.instance + ".clerk.accounts.dev";
  return null;
}

const jwksCache = new Map(); // fapi -> { keys: [], ts: number }

async function getJwks(fapi) {
  const cached = jwksCache.get(fapi);
  if (cached && Date.now() - cached.ts < 60 * 60 * 1000) return cached.keys;
  const r = await fetch(fapi + "/.well-known/jwks.json");
  if (!r.ok) throw new Error("JWKS fetch failed: " + r.status);
  const data = await r.json();
  const keys = Array.isArray(data.keys) ? data.keys : [];
  jwksCache.set(fapi, { keys, ts: Date.now() });
  return keys;
}

async function verifyClerkToken(token, publishableKey) {
  const fapi = clerkFrontApi(publishableKey);
  if (!fapi) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const header = b64UrlToJson(parts[0]);
  const payload = b64UrlToJson(parts[1]);
  if (!header || !payload) return null;
  if (header.alg !== "RS256" || typeof header.kid !== "string") return null;
  if (payload.iss !== fapi) return null;
  const now = Date.now();
  if (typeof payload.exp !== "number" || payload.exp * 1000 <= now) return null;
  if (typeof payload.nbf === "number" && payload.nbf * 1000 > now + 5000) return null;
  if (typeof payload.sub !== "string" || !payload.sub) return null;

  let keys = await getJwks(fapi);
  let jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) {
    jwksCache.delete(fapi);
    keys = await getJwks(fapi);
    jwk = keys.find((k) => k.kid === header.kid);
  }
  if (!jwk) return null;

  const cryptoKey = await crypto.subtle.importKey(
    "jwk",
    jwk,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["verify"],
  );
  const signature = b64UrlToBytes(parts[2]);
  const dataBytes = new TextEncoder().encode(parts[0] + "." + parts[1]);
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", cryptoKey, signature, dataBytes);
  return ok ? payload.sub : null;
}

async function requireAuth(request, env) {
  const auth = request.headers.get("Authorization") || "";
  const match = auth.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  try {
    return await verifyClerkToken(match[1].trim(), env.CLERK_PUBLISHABLE_KEY);
  } catch {
    return null;
  }
}

// ─────────────── Слияние карточек (порт @workspace/card-sync) ───────────────

function cardVersion(card) {
  return card.updatedAt ?? card.lastReviewAt ?? card.reviewAt;
}

function mergeCards(first, second, deletedIds, tieWinner = "second") {
  const firstMap = new Map(first.map((c) => [c.id, c]));
  const secondMap = new Map(second.map((c) => [c.id, c]));
  const ids = new Set([...firstMap.keys(), ...secondMap.keys()]);
  const deleted = new Set(deletedIds);
  const merged = [];
  for (const id of ids) {
    if (deleted.has(id)) continue;
    const a = firstMap.get(id);
    const b = secondMap.get(id);
    if (!a) { merged.push(b); continue; }
    if (!b) { merged.push(a); continue; }
    const aTime = cardVersion(a);
    const bTime = cardVersion(b);
    merged.push(bTime > aTime || (bTime === aTime && tieWinner === "second") ? b : a);
  }
  return merged;
}

function mergeDays(a, b) {
  return [...new Set([...a, ...b])].sort();
}

function mergeDeletedIds(a, b) {
  return [...new Set([...a, ...b])];
}

function mergeSnapshots(first, second, tieWinner = "second") {
  const deletedIds = mergeDeletedIds(first.deletedIds, second.deletedIds);
  return {
    cards: mergeCards(first.cards, second.cards, deletedIds, tieWinner),
    reviewedDays: mergeDays(first.reviewedDays, second.reviewedDays),
    deletedIds,
  };
}

// ───────────── Валидация событий повторений (порт routes/cards.ts) ─────────────

function isReviewSnapshot(value) {
  if (!value || typeof value !== "object") return false;
  const s = value;
  return typeof s.reviewAt === "number" && Number.isFinite(s.reviewAt);
}

function isReviewEvent(value) {
  if (!value || typeof value !== "object") return false;
  const e = value;
  return typeof e.id === "string" && e.id.length >= 8 && e.id.length <= 100 &&
    typeof e.cardId === "string" && e.cardId.length > 0 && e.cardId.length <= 200 &&
    (e.result === "remember" || e.result === "forget" || e.result === "manual") &&
    (e.device === "web" || e.device === "mobile") &&
    isReviewSnapshot(e.before) && isReviewSnapshot(e.after) &&
    typeof e.clientCreatedAt === "number" && Number.isFinite(e.clientCreatedAt);
}

// ─────────────── Хранилище карточек: D1, при нужде gzip ───────────────

const COMPRESS_THRESHOLD = 300 * 1024; // байт

async function gzipText(text) {
  const stream = new Blob([text]).stream().pipeThrough(new CompressionStream("gzip"));
  const buf = new Uint8Array(await new Response(stream).arrayBuffer());
  return bytesToB64(buf);
}

async function gunzipText(b64) {
  const bytes = b64UrlToBytes(b64.replace(/\+/g, "-").replace(/\//g, "_"));
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  return await new Response(stream).text();
}

async function readUserData(env, userId) {
  const row = await env.DB
    .prepare("SELECT cards, reviewed_days, deleted_ids, compressed FROM user_data WHERE user_id = ?")
    .bind(userId)
    .first();
  if (!row) return { cards: [], reviewedDays: [], deletedIds: [] };
  let cardsText = row.cards;
  if (row.compressed && cardsText) cardsText = await gunzipText(cardsText);
  return {
    cards: cardsText ? JSON.parse(cardsText) : [],
    reviewedDays: row.reviewed_days ? JSON.parse(row.reviewed_days) : [],
    deletedIds: row.deleted_ids ? JSON.parse(row.deleted_ids) : [],
  };
}

async function writeUserData(env, userId, snapshot) {
  const cardsJson = JSON.stringify(snapshot.cards);
  const daysJson = JSON.stringify(snapshot.reviewedDays);
  const deletedJson = JSON.stringify(snapshot.deletedIds);
  let compressed = 0;
  let cardsStored = cardsJson;
  if (cardsJson.length > COMPRESS_THRESHOLD) {
    cardsStored = await gzipText(cardsJson);
    compressed = 1;
  }
  const now = new Date().toISOString();
  await env.DB.batch([
    env.DB.prepare("INSERT OR IGNORE INTO users (id) VALUES (?)").bind(userId),
    env.DB.prepare(
      "INSERT INTO user_data (user_id, cards, reviewed_days, deleted_ids, compressed, updated_at) " +
      "VALUES (?, ?, ?, ?, ?, ?) " +
      "ON CONFLICT(user_id) DO UPDATE SET " +
      "cards = excluded.cards, reviewed_days = excluded.reviewed_days, " +
      "deleted_ids = excluded.deleted_ids, compressed = excluded.compressed, updated_at = excluded.updated_at"
    ).bind(userId, cardsStored, daysJson, deletedJson, compressed, now),
  ]);
}

// ─────────────────────────── Аудио (R2) ───────────────────────────

const AUDIO_MIME = {
  ".mp3": "audio/mpeg",
  ".ogg": "audio/ogg",
  ".wav": "audio/wav",
  ".m4a": "audio/mp4",
  ".aac": "audio/aac",
  ".webm": "audio/webm",
  ".opus": "audio/ogg; codecs=opus",
};

function extOf(name) {
  const i = name.lastIndexOf(".");
  return i === -1 ? "" : name.slice(i).toLowerCase();
}

function randomHexName(ext) {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("") + ext;
}

// ─────────────────────────── Маршруты ───────────────────────────

async function handleApi(request, env, ctx, url) {
  const method = request.method;
  const path = url.pathname;
  const cors = corsHeaders(request);

  if (method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

  // GET /api/healthz
  if (method === "GET" && path === "/api/healthz") {
    return json({ status: "ok" }, 200, cors);
  }

  // GET|PUT /api/cards
  if ((method === "GET" || method === "PUT") && path === "/api/cards") {
    const userId = await requireAuth(request, env);
    if (!userId) return json({ error: "Unauthorized" }, 401, cors);

    const clientUserId = request.headers.get("x-client-user-id");
    if (clientUserId && clientUserId !== userId) {
      return json({ error: "Account changed during synchronization" }, 409, cors);
    }

    if (method === "GET") {
      const data = await readUserData(env, userId);
      return json(data, 200, cors);
    }

    // PUT
    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "Invalid payload" }, 400, cors);
    }
    if (!body || !Array.isArray(body.cards)) {
      return json({ error: "Invalid payload" }, 400, cors);
    }

    const current = await readUserData(env, userId);
    // Серверная версия побеждает при равных таймстампах (tieWinner "first" для входящего снимка)
    const merged = mergeSnapshots(
      current,
      { cards: body.cards, reviewedDays: Array.isArray(body.reviewedDays) ? body.reviewedDays : [], deletedIds: Array.isArray(body.deletedIds) ? body.deletedIds : [] },
      "first",
    );
    await writeUserData(env, userId, merged);
    return json({ ok: true }, 200, cors);
  }

  // POST /api/review-events
  if (method === "POST" && path === "/api/review-events") {
    const userId = await requireAuth(request, env);
    if (!userId) return json({ error: "Unauthorized" }, 401, cors);

    const clientUserId = request.headers.get("x-client-user-id");
    if (clientUserId && clientUserId !== userId) {
      return json({ error: "Account changed during synchronization" }, 409, cors);
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "Invalid review events" }, 400, cors);
    }
    const events = body ? body.events : undefined;
    if (!Array.isArray(events) || events.length === 0 || events.length > 100 || !events.every(isReviewEvent)) {
      return json({ error: "Invalid review events" }, 400, cors);
    }

    const now = new Date().toISOString();
    const stmts = [env.DB.prepare("INSERT OR IGNORE INTO users (id) VALUES (?)").bind(userId)];
    for (const e of events) {
      stmts.push(
        env.DB.prepare(
          "INSERT OR IGNORE INTO review_events " +
          "(id, user_id, card_id, result, device, before, after, client_created_at, received_at) " +
          "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
        ).bind(
          e.id,
          userId,
          e.cardId,
          e.result,
          e.device,
          JSON.stringify(e.before),
          JSON.stringify(e.after),
          new Date(e.clientCreatedAt).toISOString(),
          now,
        ),
      );
    }
    await env.DB.batch(stmts);
    return json({ ok: true, accepted: events.length }, 200, cors);
  }

  // POST /api/audio (загрузка; нужно Clerk-вход ИЛИ миграционный ключ)
  if (method === "POST" && path === "/api/audio") {
    const migrationKey = request.headers.get("x-migration-key");
    const migrationOk = typeof migrationKey === "string" && migrationKey === env.MIGRATION_KEY;
    if (!migrationOk) {
      const userId = await requireAuth(request, env);
      if (!userId) return json({ error: "Unauthorized" }, 401, cors);
    }

    let form;
    try {
      form = await request.formData();
    } catch {
      return json({ error: "No file uploaded" }, 400, cors);
    }
    const file = form.get("file");
    if (!file || typeof file === "string") return json({ error: "No file uploaded" }, 400, cors);

    const ext = extOf(file.name) || ".mp3";
    const allowed = [".mp3", ".ogg", ".wav", ".m4a", ".aac", ".webm", ".opus"];
    const mimeOk = typeof file.type === "string" && file.type.startsWith("audio/");
    if (!allowed.includes(ext) && !mimeOk) {
      return json({ error: "Only audio files are allowed" }, 400, cors);
    }
    if (file.size > 20 * 1024 * 1024) {
      return json({ error: "File too large" }, 400, cors);
    }

    // При переезде сохраняем прежнее имя файла (ссылки в карточках не ломаются)
    const requested = form.get("filename");
    let filename;
    if (migrationOk && typeof requested === "string" &&
        /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/.test(requested) && extOf(requested) === ext) {
      filename = requested;
    } else {
      filename = randomHexName(ext);
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!env.AUDIO) return json({ error: "Audio storage unavailable" }, 503, cors);
    await env.AUDIO.put(filename, bytes, {
      httpMetadata: { contentType: AUDIO_MIME[ext] ?? "audio/mpeg" },
    });
    return json({ url: "/api/audio/" + filename }, 200, cors);
  }

  // POST /api/admin/import — только для переезда (миграционный ключ)
  if (method === "POST" && path === "/api/admin/import") {
    const key = request.headers.get("x-migration-key");
    if (!key || key !== env.MIGRATION_KEY) return json({ error: "Unauthorized" }, 401, cors);
    let body;
    try { body = await request.json(); } catch { return json({ error: "Invalid payload" }, 400, cors); }
    const table = body ? body.table : null;
    const rows = body ? body.rows : null;
    if (!Array.isArray(rows) || rows.length === 0 || rows.length > 100) {
      return json({ error: "Invalid payload (rows)" }, 400, cors);
    }

    const str = (v) => (v == null ? null : String(v));
    const jsonObj = (v) => {
      if (v == null) return null;
      if (typeof v === "string") return v;
      return JSON.stringify(v);
    };

    if (table === "users") {
      const stmts = rows.map((r) =>
        env.DB.prepare("INSERT OR REPLACE INTO users (id, email, created_at) VALUES (?, ?, ?)")
          .bind(str(r.id), str(r.email) ?? null, str(r.created_at) ?? new Date().toISOString()));
      await env.DB.batch(stmts);
      return json({ ok: true, imported: rows.length }, 200, cors);
    }

    if (table === "user_data") {
      const stmts = [];
      for (const r of rows) {
        let cardsText = "[]";
        if (Array.isArray(r.cards)) cardsText = JSON.stringify(r.cards);
        else if (typeof r.cards === "string" && r.cards.trim()) {
          try {
            const parsed = JSON.parse(r.cards);
            cardsText = Array.isArray(parsed) ? JSON.stringify(parsed) : "[]";
          } catch { cardsText = "[]"; }
        }
        let compressed = 0;
        if (cardsText.length > COMPRESS_THRESHOLD) {
          cardsText = await gzipText(cardsText);
          compressed = 1;
        }
        stmts.push(
          env.DB.prepare(
            "INSERT OR REPLACE INTO user_data (user_id, cards, reviewed_days, deleted_ids, compressed, updated_at) " +
            "VALUES (?, ?, ?, ?, ?, ?)"
          ).bind(str(r.user_id), cardsText, pgArrayToJson(r.reviewed_days ?? r.reviewedDays),
                 pgArrayToJson(r.deleted_ids ?? r.deletedIds), compressed,
                 str(r.updated_at) ?? new Date().toISOString()));
      }
      await env.DB.batch(stmts);
      return json({ ok: true, imported: rows.length }, 200, cors);
    }

    if (table === "review_events") {
      const stmts = rows.map((r) =>
        env.DB.prepare(
          "INSERT OR REPLACE INTO review_events " +
          "(id, user_id, card_id, result, device, before, after, client_created_at, received_at) " +
          "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
        ).bind(str(r.id), str(r.user_id), str(r.card_id), str(r.result), str(r.device),
               jsonObj(r.before), jsonObj(r.after),
               str(r.client_created_at) ?? new Date().toISOString(),
               str(r.received_at) ?? new Date().toISOString()));
      await env.DB.batch(stmts);
      return json({ ok: true, imported: rows.length }, 200, cors);
    }

    return json({ error: "Unknown table" }, 400, cors);
  }

  // GET /api/admin/stats — счётчики для проверки (миграционный ключ)
  if (method === "GET" && path === "/api/admin/stats") {
    const key = request.headers.get("x-migration-key");
    if (!key || key !== env.MIGRATION_KEY) return json({ error: "Unauthorized" }, 401, cors);
    const r = await env.DB.batch([
      env.DB.prepare("SELECT COUNT(*) c FROM users"),
      env.DB.prepare("SELECT COUNT(*) c FROM user_data"),
      env.DB.prepare("SELECT COUNT(*) c FROM review_events"),
    ]);
    return json({
      users: r[0].results[0].c,
      user_data: r[1].results[0].c,
      review_events: r[2].results[0].c,
    }, 200, cors);
  }

  // GET /api/audio/:filename (с кэшем Cloudflare: повторы не тратят лимиты R2)
  if (method === "GET" && path.startsWith("/api/audio/")) {
    const filename = path.slice("/api/audio/".length);
    if (!/^[A-Za-z0-9._-]+$/.test(filename) || filename.startsWith(".")) {
      return json({ error: "Not found" }, 404, cors);
    }
    const cache = caches.default;
    const cached = await cache.match(request);
    if (cached) return cached;
    if (!env.AUDIO) return json({ error: "Audio storage unavailable" }, 503, cors);
    const obj = await env.AUDIO.get(filename);
    if (!obj) return json({ error: "Not found" }, 404, cors);
    const headers = {
      "Content-Type": obj.httpMetadata?.contentType || AUDIO_MIME[extOf(filename)] || "audio/mpeg",
      "Content-Length": String(obj.size),
      "Accept-Ranges": "bytes",
      "Cache-Control": "public, max-age=604800",
      "Access-Control-Allow-Origin": "*",
    };
    const response = new Response(obj.body, { status: 200, headers });
    ctx.waitUntil(cache.put(request, response.clone()));
    return response;
  }

  return json({ error: "Not found" }, 404, cors);
}

// ─────────────────────────── Точка входа ───────────────────────────

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    try {
      if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
        return await handleApi(request, env, ctx, url);
      }
      // Всё остальное — статика сайта (SPA)
      if (env.ASSETS) return env.ASSETS.fetch(request);
      return new Response("Сайт переезжает на Cloudflare. API уже работает.", {
        status: 200,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    } catch (err) {
      return json({ error: "Internal server error" }, 500, {});
    }
  },
};