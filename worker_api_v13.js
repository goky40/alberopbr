/**
 * RSI v1.3.0 Server API & Access Boundary Module (Cloudflare D1 RSI_DB)
 * Enforces:
 * - Verified HMAC-SHA256 customer session tokens (server-side derived user_id; ignores client-supplied user_id/is_admin)
 * - Strict customer ownership boundary (Customer A cannot read/edit/delete Customer B's cases)
 * - Roblox username recurrence index (submission_count & distinct_customer_count) WITHOUT cross-customer merging
 * - Independent customer_visit_count vs account_submission_count
 * - Full unmasked email_address & payer_email persistence and retrieval for owner + authorized operator
 * - Prohibited credential rejection (passwords, OTPs, backup codes, .ROBLOSECURITY, tokens, CVV, full card numbers)
 * - Fail-closed operator dashboard API with admin_audit_log
 */

const PROHIBITED_FIELD_RE = /(password|passcode|otp_code|backup_code|authenticator_secret|roblosecurity|\.ROBLOSECURITY|cvv|cvc|card_number|full_card|private_key)/i;
const SESSION_TTL_SEC = 7 * 24 * 3600;
const VISIT_INACTIVITY_MS = 30 * 60 * 1000;
const RETENTION_DEFAULT_DAYS = 365;

function jsonResp(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...extraHeaders }
  });
}

function b64urlEncode(bytes) {
  let bin = "";
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function b64urlDecode(str) {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function timingSafeEqualStr(a, b) {
  const sa = String(a || ""), sb = String(b || "");
  if (sa.length !== sb.length) return false;
  let diff = 0;
  for (let i = 0; i < sa.length; i++) diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
  return diff === 0;
}

async function signSessionToken(payloadObj, secret) {
  if (!secret) throw new Error("RSI_SESSION_SECRET is not configured on Worker.");
  const enc = new TextEncoder();
  const bodyB64 = b64urlEncode(enc.encode(JSON.stringify(payloadObj)));
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(bodyB64));
  return `${bodyB64}.${b64urlEncode(sig)}`;
}

async function verifySessionToken(token, secret) {
  if (!token || !secret || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [bodyB64, sigB64] = parts;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const expectedSig = b64urlEncode(await crypto.subtle.sign("HMAC", key, enc.encode(bodyB64)));
  if (!timingSafeEqualStr(expectedSig, sigB64)) return null;
  try {
    const json = JSON.parse(new TextDecoder().decode(b64urlDecode(bodyB64)));
    if (!json || !json.user_id || (json.exp && Date.now() / 1000 > json.exp)) return null;
    return json;
  } catch (_) {
    return null;
  }
}

function scanProhibitedSecrets(obj, pathPrefix = "") {
  if (!obj || typeof obj !== "object") return null;
  for (const [k, v] of Object.entries(obj)) {
    const p = pathPrefix ? `${pathPrefix}.${k}` : k;
    if (PROHIBITED_FIELD_RE.test(k) && v !== null && v !== undefined && String(v).trim() !== "") {
      return p;
    }
    if (typeof v === "string" && /_\|WARNING:-DO-NOT-SHARE-THIS/i.test(v)) {
      return p;
    }
    if (typeof v === "object") {
      const nested = scanProhibitedSecrets(v, p);
      if (nested) return nested;
    }
  }
  return null;
}

function normalizeRobloxUsername(u) {
  const clean = String(u || "").replace(/^@+/, "").trim();
  if (!/^[A-Za-z0-9_]{3,32}$/.test(clean)) return null;
  return { display: clean, normalized: clean.toLowerCase() };
}

async function shaHex(input) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(input || "")));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
}

export function redactSensitiveEmailText(raw) {
  let s = String(raw || "");
  s = s.replace(/_\|WARNING:-DO-NOT-SHARE-THIS[^\s"'`<>]*/gi, "[REDACTED_ROBLOSECURITY]");
  s = s.replace(/(?:password|passcode|otp|verification\s*code|backup\s*code|authenticator\s*secret)\s*[:=]\s*[^\s,;]+/gi, "[REDACTED_CREDENTIAL]");
  s = s.replace(/\b(?:\d[ -]*?){13,19}\b/g, "[REDACTED_CARD]");
  return s;
}

export function classifyInboundRobloxEmail(text) {
  const s = String(text || "");
  if (/not enough information|unable to verify ownership|cannot assist further|final decision/i.test(s)) {
    return { code: "DENIAL_FINAL", explanation_ar: "رد رفض نهائي أو تعذّر التحقق من الملكية من دعم روبلوكس." };
  }
  if (/ownership verified|verified your ownership|updated the email|reset your password|account has been secured|successfully updated|appeal accepted|reinstated/i.test(s)) {
    return { code: "OWNERSHIP_VERIFIED_OR_RESET", explanation_ar: "تقدم إيجابي: تم قبول التوثيق / تحديث البريد أو إرسال رابط استعادة الحساب." };
  }
  if (/human|agent|specialist|escalated|reviewing your account/i.test(s)) {
    return { code: "HUMAN_SPECIALIST_REPLY", explanation_ar: "رد من موظف دعم بشري أو تصعيد للمراجعة المتخصصة." };
  }
  if (/beginning of the email|first few letters|email prefix|hint/i.test(s)) {
    return { code: "EMAIL_PREFIX_REQUEST", explanation_ar: "طلب تأكيد بادئة/أول أحرف البريد الإلكتروني المسجل." };
  }
  if (/receipt|billing|earliest purchase|proof of ownership|verify ownership/i.test(s)) {
    return { code: "OWNERSHIP_EVIDENCE_REQUEST", explanation_ar: "طلب إثبات ملكية أو أقدم فاتورة شراء لتأكيد الحساب." };
  }
  if (/reset.*password|recovery form|forgot password|self-service/i.test(s)) {
    return { code: "PORTAL_REFERRAL", explanation_ar: "تحويل تلقائي إلى بوابة الاسترداد الذاتية (Recovery Portal)." };
  }
  if (/appeal|community standards|moderation|terminated/i.test(s)) {
    return { code: "MODERATION_APPEAL_ROUTING", explanation_ar: "توجيه خاص بالالتماسات وإجراءات الإشراف." };
  }
  if (/ticket.*closed|automatically closed|no longer monitored/i.test(s)) {
    return { code: "AUTO_CLOSE_DEFLECTION", explanation_ar: "إغلاق تلقائي للتذكرة بدون حل مباشر." };
  }
  return { code: "AUTOMATED_ACK", explanation_ar: "إشعار استلام آلي من دعم روبلوكس." };
}

async function deriveAesKey(secretStr) {
  const hashBuf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(secretStr || "")));
  return crypto.subtle.importKey("raw", hashBuf, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}

async function encryptSecret(plainText, keySecret) {
  if (!keySecret) throw new Error("TOKEN_ENCRYPTION_KEY is not configured.");
  const key = await deriveAesKey(keySecret);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(String(plainText || "")));
  return `v1:${b64urlEncode(iv)}.${b64urlEncode(new Uint8Array(ct))}`;
}

async function decryptSecret(cipherText, keySecret) {
  if (!cipherText || !keySecret || !String(cipherText).startsWith("v1:")) return null;
  const [ivB64, ctB64] = String(cipherText).slice(3).split(".");
  if (!ivB64 || !ctB64) return null;
  const key = await deriveAesKey(keySecret);
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64urlDecode(ivB64) }, key, b64urlDecode(ctB64));
  return new TextDecoder().decode(pt);
}

const JWKS_MEM_CACHE = new Map();

async function resolveJwksKeys(jwksUrl, jwksJsonStr) {
  if (jwksJsonStr) {
    try {
      const parsed = typeof jwksJsonStr === "string" ? JSON.parse(jwksJsonStr) : jwksJsonStr;
      return Array.isArray(parsed?.keys) ? parsed.keys : [];
    } catch (_) { return []; }
  }
  if (!jwksUrl) return [];
  const cached = JWKS_MEM_CACHE.get(jwksUrl);
  if (cached && Date.now() < cached.expiresAt) return cached.keys;
  try {
    const res = await fetch(jwksUrl);
    if (!res.ok) return [];
    const json = await res.json();
    const keys = Array.isArray(json?.keys) ? json.keys : [];
    JWKS_MEM_CACHE.set(jwksUrl, { keys, expiresAt: Date.now() + 10 * 60 * 1000 });
    return keys;
  } catch (_) {
    return [];
  }
}

async function verifyRs256Jwt(jwt, { expectedIssuers, expectedAud, jwksUrl, jwksJson }) {
  if (!jwt || typeof jwt !== "string") return { ok: false, code: "MISSING_JWT" };
  const parts = jwt.split(".");
  if (parts.length !== 3) return { ok: false, code: "MALFORMED_JWT" };
  const [hdrB64, payloadB64, sigB64] = parts;
  let hdr, claims;
  try {
    hdr = JSON.parse(new TextDecoder().decode(b64urlDecode(hdrB64)));
    claims = JSON.parse(new TextDecoder().decode(b64urlDecode(payloadB64)));
  } catch (_) {
    return { ok: false, code: "INVALID_JWT_ENCODING" };
  }
  if (!hdr || hdr.alg !== "RS256") return { ok: false, code: "UNSUPPORTED_JWT_ALG" };

  const nowSec = Math.floor(Date.now() / 1000);
  if (!claims || typeof claims.exp !== "number" || nowSec >= claims.exp) {
    return { ok: false, code: "JWT_EXPIRED" };
  }
  if (typeof claims.nbf === "number" && nowSec + 30 < claims.nbf) {
    return { ok: false, code: "JWT_NOT_YET_VALID" };
  }
  if (expectedIssuers && expectedIssuers.length) {
    const iss = String(claims.iss || "");
    if (!expectedIssuers.includes(iss)) return { ok: false, code: "INVALID_JWT_ISSUER" };
  }
  if (expectedAud) {
    const audList = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
    if (!audList.includes(expectedAud)) return { ok: false, code: "INVALID_JWT_AUDIENCE" };
  }

  const keys = await resolveJwksKeys(jwksUrl, jwksJson);
  const candidate = keys.find(k => !hdr.kid || k.kid === hdr.kid);
  if (!candidate) return { ok: false, code: "JWT_SIGNING_KEY_NOT_FOUND" };

  try {
    const pubKey = await crypto.subtle.importKey("jwk", candidate, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    const sigBytes = b64urlDecode(sigB64);
    const dataBytes = new TextEncoder().encode(`${hdrB64}.${payloadB64}`);
    const valid = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", pubKey, sigBytes, dataBytes);
    if (!valid) return { ok: false, code: "INVALID_JWT_SIGNATURE" };
    return { ok: true, claims };
  } catch (_) {
    return { ok: false, code: "JWT_VERIFY_ERROR" };
  }
}

async function resolveSessionRole(env, verifiedEmail) {
  const cleanEmail = String(verifiedEmail || "").trim().toLowerCase();
  if (!cleanEmail || !env.OWNER_EMAIL_HASH) return "CUSTOMER";
  const salted = env.OWNER_HASH_SALT ? `${env.OWNER_HASH_SALT}:${cleanEmail}` : cleanEmail;
  const computed = await shaHex(salted);
  return timingSafeEqualStr(computed, String(env.OWNER_EMAIL_HASH).trim().toLowerCase()) ? "SUPER_ADMIN" : "CUSTOMER";
}

async function requireCustomerAuth(request, env, cors) {
  if (!env.RSI_DB) return { errorResp: jsonResp({ ok: false, error: "RSI_DB D1 binding not configured." }, 503, cors) };
  if (!env.RSI_SESSION_SECRET) return { errorResp: jsonResp({ ok: false, error: "Server auth secret not configured." }, 503, cors) };
  const auth = request.headers.get("Authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  const verified = await verifySessionToken(token, env.RSI_SESSION_SECRET);
  if (!verified) return { errorResp: jsonResp({ ok: false, error: "Authentication required.", code: "UNAUTHORIZED" }, 401, cors) };

  const user = await env.RSI_DB.prepare("SELECT * FROM rsi_users WHERE user_id = ?").bind(verified.user_id).first();
  if (!user) {
    return { errorResp: jsonResp({ ok: false, error: "Customer profile not found." }, 401, cors) };
  }
  if (user.account_status === "BANNED") {
    return { errorResp: jsonResp({ ok: false, error: "Account is suspended/banned.", code: "ACCOUNT_BANNED" }, 403, cors) };
  }
  if (user.account_status !== "ACTIVE") {
    return { errorResp: jsonResp({ ok: false, error: "Customer profile inactive." }, 401, cors) };
  }
  return { user, sessionRole: verified.role || "CUSTOMER" };
}

async function requireOperatorAuth(request, env, cors) {
  if (!env.RSI_DB) return { errorResp: jsonResp({ ok: false, error: "RSI_DB D1 binding not configured." }, 503, cors) };
  const provided = request.headers.get("X-Admin-Token") || "";
  const adminKey = env.RSI_ADMIN_KEY || "";
  if (provided) {
    if (!adminKey) {
      return { errorResp: jsonResp({ ok: false, error: "Operator authentication secret not configured (RSI_ADMIN_KEY).", code: "ADMIN_UNCONFIGURED" }, 503, cors) };
    }
    if (timingSafeEqualStr(provided, adminKey)) {
      // A shared operator key grants OPERATOR access only; it must never
      // inherit SUPER_ADMIN-only moderation privileges.
      return { adminActor: "authorized_operator", role: "OPERATOR" };
    }
    return { errorResp: jsonResp({ ok: false, error: "Operator authorization denied.", code: "FORBIDDEN_ADMIN" }, 403, cors) };
  }

  // Also check cryptographically verified SUPER_ADMIN session bearer
  const auth = request.headers.get("Authorization") || "";
  const bearer = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (bearer && env.RSI_SESSION_SECRET) {
    const verified = await verifySessionToken(bearer, env.RSI_SESSION_SECRET);
    if (verified && (verified.role === "SUPER_ADMIN" || verified.role === "OPERATOR")) {
      const user = await env.RSI_DB.prepare("SELECT user_id, verified_email, account_status FROM rsi_users WHERE user_id = ?").bind(verified.user_id).first();
      if (user && user.account_status === "ACTIVE") {
        return { adminActor: `${verified.role}:${user.user_id}`, sessionUserId: user.user_id, role: verified.role };
      }
    }
    return { errorResp: jsonResp({ ok: false, error: "Operator authorization denied.", code: "FORBIDDEN_ADMIN" }, 403, cors) };
  }

  if (!adminKey) {
    return { errorResp: jsonResp({ ok: false, error: "Operator authentication secret not configured (RSI_ADMIN_KEY).", code: "ADMIN_UNCONFIGURED" }, 503, cors) };
  }
  return { errorResp: jsonResp({ ok: false, error: "Operator authorization denied.", code: "FORBIDDEN_ADMIN" }, 403, cors) };
}

async function recordAdminAudit(env, { adminActor, action, targetRecordId, targetType, result }) {
  if (!env.RSI_DB) return;
  try {
    await env.RSI_DB.prepare(
      "INSERT INTO admin_audit_log (audit_id, admin_actor, action, target_record_id, target_type, result, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
    ).bind(
      "AUD-" + crypto.randomUUID(),
      adminActor,
      action,
      targetRecordId || null,
      targetType || null,
      result,
      new Date().toISOString()
    ).run();
  } catch (_) {}
}

async function refreshRobloxAccountRecurrence(db, normalizedUsername, displayUsername, nowIso) {
  const existing = await db.prepare("SELECT * FROM roblox_accounts WHERE normalized_username = ?").bind(normalizedUsername).first();
  const agg = await db.prepare(
    "SELECT COUNT(*) AS sub_cnt, COUNT(DISTINCT user_id) AS cust_cnt FROM rsi_cases WHERE LOWER(username) = ? AND lifecycle_status != 'DELETED'"
  ).bind(normalizedUsername).first();
  const subCnt = Number(agg?.sub_cnt || 0);
  const custCnt = Number(agg?.cust_cnt || 0);

  if (existing) {
    await db.prepare(
      "UPDATE roblox_accounts SET display_username = ?, last_seen_at = ?, submission_count = ?, distinct_customer_count = ? WHERE roblox_account_id = ?"
    ).bind(displayUsername, nowIso, subCnt, custCnt, existing.roblox_account_id).run();
    return { ...existing, display_username: displayUsername, last_seen_at: nowIso, submission_count: subCnt, distinct_customer_count: custCnt };
  }
  const acctId = "RBX-" + crypto.randomUUID();
  await db.prepare(
    "INSERT INTO roblox_accounts (roblox_account_id, normalized_username, display_username, first_seen_at, last_seen_at, submission_count, distinct_customer_count) VALUES (?, ?, ?, ?, ?, ?, ?)"
  ).bind(acctId, normalizedUsername, displayUsername, nowIso, nowIso, subCnt, custCnt).run();
  return { roblox_account_id: acctId, normalized_username: normalizedUsername, display_username: displayUsername, first_seen_at: nowIso, last_seen_at: nowIso, submission_count: subCnt, distinct_customer_count: custCnt };
}

export async function handleV13Api(request, env, cors) {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method.toUpperCase();
  const nowIso = new Date().toISOString();

  // ── 0. PUBLIC AUTH CONFIG (/api/auth/config) ───────────────────────────────
  if (path === "/api/auth/config" && method === "GET") {
    return jsonResp({
      ok: true,
      google_oauth_enabled: Boolean(env.GOOGLE_OAUTH_CLIENT_ID),
      google_client_id: env.GOOGLE_OAUTH_CLIENT_ID || null,
      dev_adapter_enabled: env.RSI_ALLOW_DEV_ADAPTER === "true"
    }, 200, cors);
  }

  // ── PROXY ARCHIVE DOWNLOAD (FOR DIRECT URL DATA INSPECTION) ─────────────────
  if (path === "/api/proxy-archive" && method === "GET") {
    const targetUrl = url.searchParams.get("url");
    if (!targetUrl || !/^https?:\/\/.+/i.test(targetUrl)) {
      return jsonResp({ ok: false, error: "Valid HTTP(S) URL required.", code: "INVALID_URL" }, 400, cors);
    }
    const lower = targetUrl.toLowerCase();
    if (!lower.includes("access-results.zip") && !lower.includes(".zip")) {
      return jsonResp({ ok: false, error: "Target URL must point to access-results.zip archive.", code: "INVALID_ARCHIVE_NAME" }, 400, cors);
    }
    try {
      const upstream = await fetch(targetUrl, {
        headers: { "User-Agent": "AlberOPBR-RSI-Forensics/1.3.0" }
      });
      if (!upstream.ok) {
        return jsonResp({ ok: false, error: `Upstream server returned HTTP ${upstream.status}` }, 502, cors);
      }
      const cType = upstream.headers.get("Content-Type") || "application/zip";
      const body = await upstream.arrayBuffer();
      if (body.byteLength > 60 * 1024 * 1024) {
        return jsonResp({ ok: false, error: "Archive exceeds maximum permitted size (60MB).", code: "PAYLOAD_TOO_LARGE" }, 413, cors);
      }
      return new Response(body, {
        status: 200,
        headers: {
          ...cors,
          "Content-Type": cType,
          "Content-Disposition": 'attachment; filename="access-results.zip"',
          "Cache-Control": "no-store"
        }
      });
    } catch (e) {
      return jsonResp({ ok: false, error: `Failed to fetch archive from URL: ${e?.message || e}` }, 502, cors);
    }
  }

  // ── 1. SESSION AUTHENTICATION (/api/auth/session) ────────────────────────────
  if (path === "/api/auth/session" && method === "POST") {
    if (!env.RSI_DB || !env.RSI_SESSION_SECRET) {
      return jsonResp({ ok: false, error: "Database or session secret not configured." }, 503, cors);
    }
    const body = await request.json().catch(() => ({}));
    // Never accept raw user_id / is_admin / unverified Cf-Access headers as trusted identity
    let provider = String(body.auth_provider || "").trim();
    let subject = String(body.auth_subject || "").trim();
    let verifiedEmail = String(body.verified_email || "").trim();
    const cfJwtAssertion = request.headers.get("Cf-Access-Jwt-Assertion") || "";
    const cfHeaderEmail = request.headers.get("Cf-Access-Authenticated-User-Email") || "";

    if (cfJwtAssertion || cfHeaderEmail) {
      if (!cfJwtAssertion) {
        return jsonResp({ ok: false, error: "Spoofed or unverified Cloudflare Access header rejected without signed Cf-Access-Jwt-Assertion.", code: "CF_ACCESS_JWT_REQUIRED" }, 401, cors);
      }
      if (!env.CF_ACCESS_AUD || (!env.CF_ACCESS_TEAM_DOMAIN && !env.CF_ACCESS_JWKS_JSON)) {
        return jsonResp({ ok: false, error: "Cloudflare Access verification parameters not configured.", code: "CF_ACCESS_UNCONFIGURED" }, 503, cors);
      }
      const cfTeamIss = env.CF_ACCESS_TEAM_DOMAIN ? `https://${String(env.CF_ACCESS_TEAM_DOMAIN).replace(/^https?:\/\//, "").replace(/\/$/, "")}` : "";
      const jwtCheck = await verifyRs256Jwt(cfJwtAssertion, {
        expectedIssuers: cfTeamIss ? [cfTeamIss] : null,
        expectedAud: env.CF_ACCESS_AUD,
        jwksUrl: cfTeamIss ? `${cfTeamIss}/cdn-cgi/access/certs` : null,
        jwksJson: env.CF_ACCESS_JWKS_JSON || null
      });
      if (!jwtCheck.ok || !jwtCheck.claims?.email) {
        return jsonResp({ ok: false, error: "Invalid Cloudflare Access JWT assertion.", code: jwtCheck.code || "INVALID_CF_ACCESS_JWT" }, 401, cors);
      }
      if (cfHeaderEmail && cfHeaderEmail.toLowerCase() !== String(jwtCheck.claims.email).toLowerCase()) {
        return jsonResp({ ok: false, error: "Cloudflare Access header/JWT email mismatch.", code: "CF_ACCESS_EMAIL_MISMATCH" }, 401, cors);
      }
      provider = "cloudflare_access";
      verifiedEmail = String(jwtCheck.claims.email).trim();
      subject = String(jwtCheck.claims.sub || verifiedEmail.toLowerCase());
    } else if (provider === "google_oidc") {
      if (!env.GOOGLE_OAUTH_CLIENT_ID) {
        return jsonResp({ ok: false, error: "Google OAuth client ID is not configured.", code: "GOOGLE_OAUTH_UNCONFIGURED" }, 503, cors);
      }
      const idToken = String(body.id_token || "").trim();
      const jwtCheck = await verifyRs256Jwt(idToken, {
        expectedIssuers: ["https://accounts.google.com", "accounts.google.com"],
        expectedAud: env.GOOGLE_OAUTH_CLIENT_ID,
        jwksUrl: "https://www.googleapis.com/oauth2/v3/certs",
        jwksJson: env.GOOGLE_JWKS_JSON || null
      });
      if (!jwtCheck.ok || jwtCheck.claims?.email_verified !== true || !jwtCheck.claims?.email) {
        return jsonResp({ ok: false, error: "Invalid or unverified Google ID token.", code: jwtCheck.code || "INVALID_GOOGLE_JWT" }, 401, cors);
      }
      provider = "google_oidc";
      verifiedEmail = String(jwtCheck.claims.email).trim();
      subject = String(jwtCheck.claims.sub || verifiedEmail.toLowerCase());
    } else if (provider === "staging_local_adapter" && env.RSI_ALLOW_DEV_ADAPTER === "true") {
      if (!subject || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(verifiedEmail)) {
        return jsonResp({ ok: false, error: "Valid verified_email and auth_subject required." }, 400, cors);
      }
    } else {
      return jsonResp({ ok: false, error: "Configured identity provider assertion required.", code: "AUTH_PROVIDER_REQUIRED" }, 401, cors);
    }

    let user = await env.RSI_DB.prepare("SELECT * FROM rsi_users WHERE auth_provider = ? AND auth_subject = ?").bind(provider, subject).first();
    let incrementedVisit = false;
    if (!user) {
      const uid = "USR-" + (await shaHex(`${provider}:${subject}`)).slice(0, 16);
      await env.RSI_DB.prepare(
        "INSERT INTO rsi_users (user_id, auth_provider, auth_subject, verified_email, display_name, created_at, last_login_at, last_seen_at, visit_count, account_status, retention_policy_days) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 'ACTIVE', ?)"
      ).bind(uid, provider, subject, verifiedEmail, body.display_name || verifiedEmail.split("@")[0], nowIso, nowIso, nowIso, RETENTION_DEFAULT_DAYS).run();
      await env.RSI_DB.prepare(
        "INSERT INTO customer_activity (activity_id, user_id, session_started_at, session_last_seen_at, visit_incremented, auth_method) VALUES (?, ?, ?, ?, 1, ?)"
      ).bind("ACT-" + crypto.randomUUID(), uid, nowIso, nowIso, provider).run();
      incrementedVisit = true;
      user = await env.RSI_DB.prepare("SELECT * FROM rsi_users WHERE user_id = ?").bind(uid).first();
    } else {
      const elapsed = Date.now() - Date.parse(user.last_seen_at || user.last_login_at || 0);
      if (isNaN(elapsed) || elapsed > VISIT_INACTIVITY_MS || body.new_login === true) {
        incrementedVisit = true;
        await env.RSI_DB.prepare("UPDATE rsi_users SET visit_count = visit_count + 1, last_login_at = ?, last_seen_at = ? WHERE user_id = ?").bind(nowIso, nowIso, user.user_id).run();
        await env.RSI_DB.prepare(
          "INSERT INTO customer_activity (activity_id, user_id, session_started_at, session_last_seen_at, visit_incremented, auth_method) VALUES (?, ?, ?, ?, 1, ?)"
        ).bind("ACT-" + crypto.randomUUID(), user.user_id, nowIso, nowIso, provider).run();
      } else {
        await env.RSI_DB.prepare("UPDATE rsi_users SET last_seen_at = ? WHERE user_id = ?").bind(nowIso, user.user_id).run();
      }
      user = await env.RSI_DB.prepare("SELECT * FROM rsi_users WHERE user_id = ?").bind(user.user_id).first();
    }

    if (user && (user.account_status === "BANNED" || user.is_banned === 1)) {
      return jsonResp({ ok: false, error: "Account is suspended/banned.", code: "ACCOUNT_BANNED" }, 403, cors);
    }
    const role = (provider === "google_oidc" || provider === "cloudflare_access")
      ? await resolveSessionRole(env, verifiedEmail)
      : "CUSTOMER";
    // Persist Google/Role fields cleanly when 0002 migration columns exist
    try {
      const eHash = await shaHex((env.OWNER_HASH_SALT ? `${env.OWNER_HASH_SALT}:` : "") + verifiedEmail.toLowerCase().trim());
      await env.RSI_DB.prepare(
        "UPDATE rsi_users SET google_sub = COALESCE(google_sub, ?), google_email = COALESCE(google_email, ?), email_sha256_hash = ?, role = ? WHERE user_id = ?"
      ).bind(provider === "google_oidc" ? subject : null, verifiedEmail, eHash, role, user.user_id).run();
    } catch (_) {}
    await ensureDeviceMacsTable(env.RSI_DB);
    const savedMacs = (await env.RSI_DB.prepare(
      "SELECT mac_id, normalized_mac, raw_mac, label, updated_at FROM customer_device_macs WHERE user_id = ? ORDER BY updated_at DESC"
    ).bind(user.user_id).all().catch(() => ({ results: [] }))).results || [];
    const token = await signSessionToken({ user_id: user.user_id, role, exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SEC }, env.RSI_SESSION_SECRET);
    return jsonResp({ ok: true, token, role, visit_incremented: incrementedVisit, user, saved_macs: savedMacs }, 200, cors);
  }

  // ── 2. CUSTOMER PROFILE (/api/me & /api/me/notice) ───────────────────────────
  if (path === "/api/me" && method === "GET") {
    const { user, errorResp } = await requireCustomerAuth(request, env, cors);
    if (errorResp) return errorResp;
    const cntRow = await env.RSI_DB.prepare("SELECT COUNT(*) AS cnt FROM rsi_cases WHERE user_id = ?").bind(user.user_id).first();
    await ensureDeviceMacsTable(env.RSI_DB);
    const savedMacs = (await env.RSI_DB.prepare(
      "SELECT mac_id, normalized_mac, raw_mac, label, updated_at FROM customer_device_macs WHERE user_id = ? ORDER BY updated_at DESC"
    ).bind(user.user_id).all().catch(() => ({ results: [] }))).results || [];
    return jsonResp({ ok: true, user, case_count: Number(cntRow?.cnt || 0), saved_macs: savedMacs }, 200, cors);
  }

  if (path === "/api/me/notice" && method === "POST") {
    const { user, errorResp } = await requireCustomerAuth(request, env, cors);
    if (errorResp) return errorResp;
    const body = await request.json().catch(() => ({}));
    const ver = String(body.notice_version || "RSI-DATA-NOTICE-1.0").slice(0, 64);
    await env.RSI_DB.prepare("UPDATE rsi_users SET notice_version_accepted = ?, notice_accepted_at = ? WHERE user_id = ?").bind(ver, nowIso, user.user_id).run();
    return jsonResp({ ok: true, notice_version_accepted: ver, notice_accepted_at: nowIso }, 200, cors);
  }

  // ── 3. CUSTOMER CASES (/api/cases & /api/cases/:id) ──────────────────────────
  if (path === "/api/cases" && method === "GET") {
    const { user, errorResp } = await requireCustomerAuth(request, env, cors);
    if (errorResp) return errorResp;
    const rows = (await env.RSI_DB.prepare("SELECT * FROM rsi_cases WHERE user_id = ? ORDER BY updated_at DESC").bind(user.user_id).all()).results || [];
    return jsonResp({ ok: true, cases: rows }, 200, cors);
  }

  if (path === "/api/cases" && method === "POST") {
    const { user, errorResp } = await requireCustomerAuth(request, env, cors);
    if (errorResp) return errorResp;
    const body = await request.json().catch(() => ({}));
    const badSecret = scanProhibitedSecrets(body);
    if (badSecret) return jsonResp({ ok: false, error: `Prohibited credential field rejected: ${badSecret}` }, 400, cors);

    // Explicitly ignore any client-supplied user_id
    const caseId = String(body.case_id || ("RSI-" + crypto.randomUUID())).slice(0, 80);
    const rbx = normalizeRobloxUsername(body.username || body.account?.username || "");
    let rbxRow = null;
    if (rbx) {
      rbxRow = await env.RSI_DB.prepare("SELECT * FROM roblox_accounts WHERE normalized_username = ?").bind(rbx.normalized).first();
      if (!rbxRow) {
        const rid = "RBX-" + crypto.randomUUID();
        await env.RSI_DB.prepare(
          "INSERT INTO roblox_accounts (roblox_account_id, normalized_username, display_username, first_seen_at, last_seen_at, submission_count, distinct_customer_count) VALUES (?, ?, ?, ?, ?, 0, 0)"
        ).bind(rid, rbx.normalized, rbx.display, nowIso, nowIso).run();
        rbxRow = { roblox_account_id: rid };
      }
    }

    // Check existing ownership if overwriting same caseId
    const existingCase = await env.RSI_DB.prepare("SELECT user_id FROM rsi_cases WHERE case_id = ?").bind(caseId).first();
    if (existingCase && existingCase.user_id !== user.user_id) {
      return jsonResp({ ok: false, error: "Forbidden: case belongs to another customer.", code: "CASE_OWNERSHIP_DENIED" }, 403, cors);
    }

    const rel = String(body.claimant?.relationship || body.account?.claimant_role || "UNKNOWN");
    const assessStatus = String(body.ownership_assessment?.status || "NOT_ASSESSED");
    const assessReason = body.ownership_assessment?.reason || null;
    const snapshotJson = body.snapshot ? JSON.stringify(body.snapshot) : null;

    if (existingCase) {
      await env.RSI_DB.prepare(
        "UPDATE rsi_cases SET roblox_account_id = ?, case_name = ?, username = ?, display_name = ?, data_file_status = ?, objective = ?, claimant_relationship = ?, ownership_assessment_status = ?, ownership_assessment_reason = ?, workflow_stage = ?, lifecycle_status = ?, stale_analysis = ?, snapshot_json = ?, updated_at = ? WHERE case_id = ? AND user_id = ?"
      ).bind(
        rbxRow?.roblox_account_id || null, body.case_name || (rbx ? rbx.display : "Case"), rbx ? rbx.display : null,
        body.account?.display_name || null, body.data_file_status || "NOT_PROVIDED", body.user_objective || body.objective || null,
        rel, assessStatus, assessReason, body.workflow_stage || "GATEWAY", body.lifecycle_status || "IN_PROGRESS",
        body.stale_analysis ? 1 : 0, snapshotJson, nowIso, caseId, user.user_id
      ).run();
    } else {
      await env.RSI_DB.prepare(
        "INSERT INTO rsi_cases (case_id, user_id, roblox_account_id, schema_version, case_name, username, display_name, data_file_status, objective, claimant_relationship, ownership_assessment_status, ownership_assessment_reason, workflow_stage, lifecycle_status, stale_analysis, snapshot_json, created_at, updated_at) VALUES (?, ?, ?, 'RSI-CASE-2.2', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
      ).bind(
        caseId, user.user_id, rbxRow?.roblox_account_id || null, body.case_name || (rbx ? rbx.display : "Case"),
        rbx ? rbx.display : null, body.account?.display_name || null, body.data_file_status || "NOT_PROVIDED",
        body.user_objective || body.objective || null, rel, assessStatus, assessReason,
        body.workflow_stage || "GATEWAY", body.lifecycle_status || "IN_PROGRESS", body.stale_analysis ? 1 : 0,
        snapshotJson, body.created_at || nowIso, nowIso
      ).run();
    }

    let recurrence = null;
    if (rbx) {
      recurrence = await refreshRobloxAccountRecurrence(env.RSI_DB, rbx.normalized, rbx.display, nowIso);
      if (env.ALBER_CACHE) {
        try {
          const kvKey = `acct_intel:${rbx.normalized}`;
          const existingIntel = await env.ALBER_CACHE.get(kvKey, "json").catch(() => null);
          const snapObj = body.analysis_snapshot || body.snapshot || {};
          const snapData = snapObj?.caseData || snapObj;
          const rec = existingIntel && typeof existingIntel === "object" ? existingIntel : {
            username: rbx.display,
            total_lookups: 0,
            pre_purchase_checks: 0,
            reported_issues: 0,
            stolen_or_pulled_reports: 0,
            data_verified_pullbacks: 0,
            data_counter_pulls: 0,
            data_mass_reverts: 0,
            has_archive_data: false,
            age_change_flagged: false,
            gov_id_flagged: false,
            has_paid_receipts: false,
            unique_reporter_hashes: [],
            unique_buyer_hashes: [],
            first_seen_at: nowIso,
            last_seen_at: nowIso
          };
          rec.total_lookups = (rec.total_lookups || 0) + 1;
          rec.last_seen_at = nowIso;
          if (snapData && (snapData.actualPulls !== undefined || snapData.hasAgeChange !== undefined)) {
            rec.has_archive_data = true;
            rec.data_verified_pullbacks = Math.max(rec.data_verified_pullbacks || 0, Number(snapData.actualPulls || 0));
            rec.data_counter_pulls = Math.max(rec.data_counter_pulls || 0, Number(snapData.counterPulls || 0));
            rec.data_mass_reverts = Math.max(rec.data_mass_reverts || 0, Number(snapData.massReverts || 0));
            if (snapData.hasAgeChange) rec.age_change_flagged = true;
            if (snapData.govIdActive) rec.gov_id_flagged = true;
            if (Number(snapData.paidCount || 0) > 0) rec.has_paid_receipts = true;
          }
          await env.ALBER_CACHE.put(kvKey, JSON.stringify(rec), { expirationTtl: 15552000 });
        } catch (_) {}
      }
    }
    const saved = await env.RSI_DB.prepare("SELECT * FROM rsi_cases WHERE case_id = ? AND user_id = ?").bind(caseId, user.user_id).first();
    return jsonResp({ ok: true, case_record: saved, recurrence: recurrence ? { submission_count: recurrence.submission_count, distinct_customer_count: recurrence.distinct_customer_count } : null }, 200, cors);
  }

  const caseMatch = path !== "/api/cases/tickets" ? path.match(/^\/api\/cases\/([^/]+)(\/parsed-records)?$/) : null;
  if (caseMatch) {
    const { user, errorResp } = await requireCustomerAuth(request, env, cors);
    if (errorResp) return errorResp;
    const caseId = decodeURIComponent(caseMatch[1]);
    const isParsedRoute = !!caseMatch[2];

    const ownedCase = await env.RSI_DB.prepare("SELECT * FROM rsi_cases WHERE case_id = ? AND user_id = ?").bind(caseId, user.user_id).first();
    if (!ownedCase) return jsonResp({ ok: false, error: "Case not found or access denied.", code: "NOT_FOUND_OR_FORBIDDEN" }, 404, cors);

    if (isParsedRoute && method === "POST") {
      const body = await request.json().catch(() => ({}));
      const badSecret = scanProhibitedSecrets(body);
      if (badSecret) return jsonResp({ ok: false, error: `Prohibited credential field rejected: ${badSecret}` }, 400, cors);

      // Persist unmasked full emails & billing records + provenance + timeline cleanly
      if (Array.isArray(body.emails)) {
        await env.RSI_DB.prepare("DELETE FROM case_emails WHERE case_id = ? AND user_id = ?").bind(caseId, user.user_id).run();
        for (const em of body.emails) {
          if (!em || !em.address) continue;
          await env.RSI_DB.prepare(
            "INSERT INTO case_emails (email_id, case_id, user_id, email_address, roles_json, verification_status, disabled_status, control_status, portal_outcome, source_refs_json, added_utc, updated_utc, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
          ).bind(
            em.id || ("EM-" + crypto.randomUUID()), caseId, user.user_id, String(em.address).trim(),
            JSON.stringify(em.roles || ["UNKNOWN"]),
            (em.verification_status === true || em.verification_status === "VERIFIED" || em.verified === true) ? "VERIFIED" : ((em.verification_status === false || em.verification_status === "UNVERIFIED" || em.verified === false) ? "UNVERIFIED" : "UNKNOWN"),
            (em.is_disabled === true || em.disabled_status === "DISABLED" || em.disabled === true) ? "DISABLED" : ((em.is_disabled === false || em.disabled_status === "ACTIVE" || em.disabled === false) ? "ACTIVE" : "UNKNOWN"),
            em.control_status || "UNKNOWN", em.portal_outcome || "NOT_TESTED",
            JSON.stringify(em.source ? [em.source] : []), em.added_utc || null, em.updated_utc || null, nowIso
          ).run();
        }
      }
      if (Array.isArray(body.transactions)) {
        await env.RSI_DB.prepare("DELETE FROM billing_records WHERE case_id = ? AND user_id = ?").bind(caseId, user.user_id).run();
        for (const tx of body.transactions) {
          await env.RSI_DB.prepare(
            "INSERT INTO billing_records (payment_id, case_id, user_id, provider, transaction_reference, transaction_timestamp, payer_email, billing_sequence, payer_email_status, amount, currency, source_refs_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
          ).bind(
            tx.id || ("PAY-" + crypto.randomUUID()), caseId, user.user_id, tx.provider || "UNKNOWN",
            tx.transaction_id || tx.normalized_id || null, tx.timestamp_utc || null,
            tx.payer_email ? String(tx.payer_email).trim() : null,
            tx.is_first ? "FIRST_PAYMENT_BILLING" : "LATER_BILLING",
            tx.payer_email ? "PROVIDED" : "FIRST_PAYMENT_EMAIL_UNKNOWN",
            typeof tx.amount === "number" ? tx.amount : null, tx.currency || null,
            JSON.stringify([tx.source_file || "data-file-3.csv"]), nowIso
          ).run();
        }
      }
      if (Array.isArray(body.evidence)) {
        await env.RSI_DB.prepare("DELETE FROM case_evidence WHERE case_id = ? AND user_id = ?").bind(caseId, user.user_id).run();
        for (const ev of body.evidence.slice(0, 300)) {
          await env.RSI_DB.prepare(
            "INSERT INTO case_evidence (evidence_id, case_id, user_id, source_file, record_reference, field_name, raw_value, normalized_value, classification, source_timestamp, extraction_method, conflict_note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
          ).bind(
            `${caseId}:${ev.id || crypto.randomUUID()}`, caseId, user.user_id, ev.sourceFile || null,
            ev.recordRef || null, ev.recordRef || null, String(ev.value || ""), String(ev.value || ""),
            ev.classification || "UNKNOWN", ev.timestamp || null, "client_parser", ev.conflict || null, nowIso
          ).run();
        }
      }
      await env.RSI_DB.prepare("UPDATE rsi_cases SET updated_at = ?, lifecycle_status = 'ANALYZED' WHERE case_id = ? AND user_id = ?").bind(nowIso, caseId, user.user_id).run();
      return jsonResp({ ok: true, case_id: caseId, updated_at: nowIso }, 200, cors);
    }

    if (!isParsedRoute && method === "GET") {
      const emails = (await env.RSI_DB.prepare("SELECT * FROM case_emails WHERE case_id = ? AND user_id = ?").bind(caseId, user.user_id).all()).results || [];
      const billing = (await env.RSI_DB.prepare("SELECT * FROM billing_records WHERE case_id = ? AND user_id = ?").bind(caseId, user.user_id).all()).results || [];
      const evidence = (await env.RSI_DB.prepare("SELECT * FROM case_evidence WHERE case_id = ? AND user_id = ?").bind(caseId, user.user_id).all()).results || [];
      return jsonResp({ ok: true, case_record: ownedCase, emails, billing, evidence }, 200, cors);
    }

    if (!isParsedRoute && method === "PATCH") {
      const body = await request.json().catch(() => ({}));
      const badSecret = scanProhibitedSecrets(body);
      if (badSecret) return jsonResp({ ok: false, error: `Prohibited credential field rejected: ${badSecret}` }, 400, cors);
      const nextName = body.case_name !== undefined ? String(body.case_name) : ownedCase.case_name;
      const nextStatus = body.lifecycle_status !== undefined ? String(body.lifecycle_status) : ownedCase.lifecycle_status;
      const nextStage = body.workflow_stage !== undefined ? String(body.workflow_stage) : ownedCase.workflow_stage;
      const nextRel = body.claimant_relationship !== undefined ? String(body.claimant_relationship) : ownedCase.claimant_relationship;
      const nextAssess = body.ownership_assessment_status !== undefined ? String(body.ownership_assessment_status) : ownedCase.ownership_assessment_status;
      const nextReason = body.ownership_assessment_reason !== undefined ? body.ownership_assessment_reason : ownedCase.ownership_assessment_reason;
      const archivedAt = nextStatus === "ARCHIVED" ? (ownedCase.archived_at || nowIso) : (nextStatus === "OPEN" || nextStatus === "IN_PROGRESS" ? null : ownedCase.archived_at);
      await env.RSI_DB.prepare(
        "UPDATE rsi_cases SET case_name = ?, lifecycle_status = ?, workflow_stage = ?, claimant_relationship = ?, ownership_assessment_status = ?, ownership_assessment_reason = ?, archived_at = ?, updated_at = ? WHERE case_id = ? AND user_id = ?"
      ).bind(nextName, nextStatus, nextStage, nextRel, nextAssess, nextReason, archivedAt, nowIso, caseId, user.user_id).run();
      const updated = await env.RSI_DB.prepare("SELECT * FROM rsi_cases WHERE case_id = ? AND user_id = ?").bind(caseId, user.user_id).first();
      return jsonResp({ ok: true, case_record: updated }, 200, cors);
    }

    if (!isParsedRoute && method === "DELETE") {
      await env.RSI_DB.prepare("DELETE FROM rsi_cases WHERE case_id = ? AND user_id = ?").bind(caseId, user.user_id).run();
      if (ownedCase.username) {
        const r = normalizeRobloxUsername(ownedCase.username);
        if (r) await refreshRobloxAccountRecurrence(env.RSI_DB, r.normalized, r.display, nowIso);
      }
      return jsonResp({ ok: true, deleted_case_id: caseId }, 200, cors);
    }
  }

  // ── 4. OPERATOR / ADMIN DASHBOARD API (STRICTLY PROTECTED & AUDITED) ─────────
  if (path === "/api/admin/account-index" && method === "GET") {
    const { adminActor, errorResp } = await requireOperatorAuth(request, env, cors);
    if (errorResp) return errorResp;
    const accounts = (await env.RSI_DB.prepare("SELECT * FROM roblox_accounts ORDER BY last_seen_at DESC LIMIT 200").all()).results || [];
    const enriched = [];
    for (const acc of accounts) {
      const linkedCases = (await env.RSI_DB.prepare(
        "SELECT c.case_id, c.user_id, u.verified_email AS customer_email, u.visit_count AS customer_visit_count, c.username, c.objective, c.claimant_relationship, c.ownership_assessment_status, c.ownership_assessment_reason, c.lifecycle_status, c.created_at, c.updated_at FROM rsi_cases c JOIN rsi_users u ON c.user_id = u.user_id WHERE LOWER(c.username) = ? ORDER BY c.updated_at DESC"
      ).bind(acc.normalized_username).all()).results || [];

      for (const lc of linkedCases) {
        // Keep each linked case's evidence scoped to its owning customer.
        // A shared Roblox username is an aggregate recurrence key, never a data-sharing boundary.
        lc.emails = (await env.RSI_DB.prepare("SELECT email_address, roles_json, verification_status, disabled_status, control_status, source_refs_json FROM case_emails WHERE case_id = ? AND user_id = ?").bind(lc.case_id, lc.user_id).all()).results || [];
        lc.billing = (await env.RSI_DB.prepare("SELECT provider, transaction_reference, transaction_timestamp, payer_email, billing_sequence, payer_email_status FROM billing_records WHERE case_id = ? AND user_id = ?").bind(lc.case_id, lc.user_id).all()).results || [];
      }
      enriched.push({ ...acc, cases: linkedCases });
    }
    let users = [];
    try {
      users = (await env.RSI_DB.prepare(
        "SELECT user_id, auth_provider, verified_email, display_name, role, account_status, is_banned, visit_count, created_at, last_login_at FROM rsi_users ORDER BY last_login_at DESC LIMIT 200"
      ).all()).results || [];
    } catch (_) {
      try {
        users = (await env.RSI_DB.prepare(
          "SELECT user_id, auth_provider, verified_email, display_name, account_status, visit_count, created_at, last_login_at FROM rsi_users ORDER BY last_login_at DESC LIMIT 200"
        ).all()).results || [];
      } catch (__) { users = []; }
    }

    const kvIntel = [];
    let kvTelemetry = null;
    if (env.ALBER_CACHE && typeof env.ALBER_CACHE.list === "function") {
      try {
        kvTelemetry = await env.ALBER_CACHE.get("telemetry:summary", "json");
      } catch (_) {}
      try {
        const listed = await env.ALBER_CACHE.list({ prefix: "acct_intel:", limit: 50 });
        for (const k of (listed?.keys || [])) {
          const val = await env.ALBER_CACHE.get(k.name, "json").catch(() => null);
          if (val) {
            const rawUser = val.username || k.name.replace(/^acct_intel:/, "");
            const buyersCount = Array.isArray(val.unique_buyer_hashes) ? val.unique_buyer_hashes.length : (val.unique_buyers_checked || 0);
            
            // Cross-check with linked D1 accounts to backfill forensic indicators if available in snapshot
            let verifiedPulls = val.data_verified_pullbacks || 0;
            let counterPulls = val.data_counter_pulls || 0;
            let ageFlagged = !!val.age_change_flagged;
            let govFlagged = !!val.gov_id_flagged;
            let paidFlagged = !!val.has_paid_receipts;

            const normKey = rawUser.toLowerCase().replace(/^@+/, "");
            const d1Acc = enriched.find(a => (a.normalized_username || "").toLowerCase() === normKey);
            if (d1Acc && Array.isArray(d1Acc.cases)) {
              for (const c of d1Acc.cases) {
                if (c.snapshot_json) {
                  try {
                    const snap = JSON.parse(c.snapshot_json);
                    const cd = snap?.caseData || snap;
                    if (cd.actualPulls) verifiedPulls = Math.max(verifiedPulls, Number(cd.actualPulls));
                    if (cd.counterPulls) counterPulls = Math.max(counterPulls, Number(cd.counterPulls));
                    if (cd.hasAgeChange) ageFlagged = true;
                    if (cd.govIdActive) govFlagged = true;
                    if (cd.paidCount) paidFlagged = true;
                  } catch (_) {}
                }
                if (Array.isArray(c.billing) && c.billing.length > 0) paidFlagged = true;
              }
            }

            kvIntel.push({
              key: k.name,
              username: rawUser,
              lookups: val.total_lookups || 0,
              total_lookups: val.total_lookups || 0,
              buyers: buyersCount,
              unique_buyers_checked: buyersCount,
              issues: val.reported_issues || 0,
              reported_issues: val.reported_issues || 0,
              pulls: verifiedPulls,
              data_verified_pullbacks: verifiedPulls,
              counter_pulls: counterPulls,
              data_counter_pulls: counterPulls,
              mass_reverts: val.data_mass_reverts || 0,
              data_mass_reverts: val.data_mass_reverts || 0,
              age_change_flagged: ageFlagged,
              gov_id_flagged: govFlagged,
              has_archive_data: !!val.has_archive_data,
              has_paid_receipts: paidFlagged,
              firstSeen: val.first_seen_at || null,
              lastSeen: val.last_seen_at || null,
              first_seen_at: val.first_seen_at || null,
              last_seen_at: val.last_seen_at || null,
              ...val
            });
          }
        }
      } catch (_) {}
    }

    await recordAdminAudit(env, { adminActor, action: "VIEW_ACCOUNT_INDEX", targetType: "roblox_accounts", result: "OK" });
    return jsonResp({ ok: true, accounts: enriched, users, kv_intel: kvIntel, kv_telemetry: kvTelemetry }, 200, cors);
  }

  const adminCaseMatch = path.match(/^\/api\/admin\/cases\/([^/]+)$/);
  if (adminCaseMatch && method === "GET") {
    const { adminActor, errorResp } = await requireOperatorAuth(request, env, cors);
    if (errorResp) return errorResp;
    const caseId = decodeURIComponent(adminCaseMatch[1]);
    const rec = await env.RSI_DB.prepare(
      "SELECT c.*, u.verified_email AS customer_email, u.visit_count AS customer_visit_count FROM rsi_cases c JOIN rsi_users u ON c.user_id = u.user_id WHERE c.case_id = ?"
    ).bind(caseId).first();
    if (!rec) return jsonResp({ ok: false, error: "Case not found" }, 404, cors);
    const emails = (await env.RSI_DB.prepare("SELECT * FROM case_emails WHERE case_id = ? AND user_id = ?").bind(caseId, rec.user_id).all()).results || [];
    const billing = (await env.RSI_DB.prepare("SELECT * FROM billing_records WHERE case_id = ? AND user_id = ?").bind(caseId, rec.user_id).all()).results || [];
    const evidence = (await env.RSI_DB.prepare("SELECT * FROM case_evidence WHERE case_id = ? AND user_id = ?").bind(caseId, rec.user_id).all()).results || [];
    await recordAdminAudit(env, { adminActor, action: "VIEW_CASE_DETAIL", targetRecordId: caseId, targetType: "rsi_cases", result: "OK" });
    return jsonResp({ ok: true, case_record: rec, emails, billing, evidence }, 200, cors);
  }

  if (path === "/api/admin/audit-log" && method === "GET") {
    const { adminActor, errorResp } = await requireOperatorAuth(request, env, cors);
    if (errorResp) return errorResp;
    const logs = (await env.RSI_DB.prepare("SELECT * FROM admin_audit_log ORDER BY created_at DESC LIMIT 100").all()).results || [];
    return jsonResp({ ok: true, logs, requested_by: adminActor }, 200, cors);
  }

  // ── 5. SUPER_ADMIN BAN / UNBAN MODERATION CONTROLS ────────────────────────────
  if ((path === "/api/admin/ban-customer" || path === "/api/admin/unban-customer") && method === "POST") {
    const authOp = await requireOperatorAuth(request, env, cors);
    if (authOp.errorResp) return authOp.errorResp;
    if (authOp.role !== "SUPER_ADMIN") {
      return jsonResp({ ok: false, error: "SUPER_ADMIN privileges required for user moderation.", code: "SUPER_ADMIN_REQUIRED" }, 403, cors);
    }
    const body = await request.json().catch(() => ({}));
    const targetUserId = String(body.target_user_id || "").trim();
    if (!targetUserId) return jsonResp({ ok: false, error: "target_user_id is required." }, 400, cors);
    if (authOp.sessionUserId && targetUserId === authOp.sessionUserId) {
      return jsonResp({ ok: false, error: "Administrators cannot self-ban.", code: "CANNOT_SELF_BAN" }, 400, cors);
    }
    const target = await env.RSI_DB.prepare("SELECT user_id, verified_email FROM rsi_users WHERE user_id = ?").bind(targetUserId).first();
    if (!target) return jsonResp({ ok: false, error: "Target customer not found." }, 404, cors);

    const isBan = path.endsWith("ban-customer") && !path.endsWith("unban-customer");
    const reason = String(body.ban_reason || (isBan ? "Policy violation" : "Reinstated by owner")).slice(0, 300);
    await env.RSI_DB.prepare(
      "UPDATE rsi_users SET account_status = ?, is_banned = ?, ban_reason = ?, banned_at = ?, banned_by = ? WHERE user_id = ?"
    ).bind(isBan ? "BANNED" : "ACTIVE", isBan ? 1 : 0, isBan ? reason : null, isBan ? nowIso : null, isBan ? authOp.adminActor : null, targetUserId).run();

    await recordAdminAudit(env, {
      adminActor: authOp.adminActor,
      action: isBan ? "BAN_CUSTOMER" : "UNBAN_CUSTOMER",
      targetRecordId: targetUserId,
      targetType: "rsi_users",
      result: isBan ? `BANNED: ${reason}` : "ACTIVE"
    });
    return jsonResp({ ok: true, target_user_id: targetUserId, account_status: isBan ? "BANNED" : "ACTIVE", is_banned: isBan ? 1 : 0 }, 200, cors);
  }

  // ── 6. SEPARATE GMAIL.READONLY OAUTH & 6-RULE ROBLOX GMAIL MONITOR ───────────
  if (path === "/api/oauth/gmail/connect" && method === "POST") {
    const { user, errorResp } = await requireCustomerAuth(request, env, cors);
    if (errorResp) return errorResp;
    if (!env.TOKEN_ENCRYPTION_KEY) {
      return jsonResp({ ok: false, error: "TOKEN_ENCRYPTION_KEY not configured on Worker.", code: "ENCRYPTION_UNCONFIGURED" }, 503, cors);
    }
    const body = await request.json().catch(() => ({}));
    const grantedScope = String(body.granted_scope || "").trim();
    const scopeParts = grantedScope.split(/\s+/).filter(Boolean);
    const hasProhibitedWrite = scopeParts.some(s => /gmail\.(send|compose|modify|insert|labels)|mail\.google\.com/i.test(s));
    if (hasProhibitedWrite || !scopeParts.includes("https://www.googleapis.com/auth/gmail.readonly")) {
      return jsonResp({
        ok: false,
        error: "Strictly read-only scope (https://www.googleapis.com/auth/gmail.readonly) is allowed; write scopes are prohibited.",
        code: "PROHIBITED_GMAIL_SCOPE"
      }, 403, cors);
    }
    const accessToken = String(body.access_token || "").trim();
    const refreshToken = String(body.refresh_token || "").trim();
    const accountEmail = String(body.account_email || "").trim().toLowerCase();
    if (!accessToken) return jsonResp({ ok: false, error: "access_token is required." }, 400, cors);

    const encAccess = await encryptSecret(accessToken, env.TOKEN_ENCRYPTION_KEY);
    const encRefresh = refreshToken ? await encryptSecret(refreshToken, env.TOKEN_ENCRYPTION_KEY) : null;
    const connId = "GML-" + crypto.randomUUID();
    const providerKey = accountEmail && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(accountEmail)
      ? `google_gmail:${accountEmail}`
      : "google_gmail";

    await env.RSI_DB.prepare(
      `INSERT INTO customer_oauth_connections (connection_id, user_id, provider, granted_scope, encrypted_access_token, encrypted_refresh_token, token_expires_at, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?)
       ON CONFLICT(user_id, provider) DO UPDATE SET granted_scope = excluded.granted_scope, encrypted_access_token = excluded.encrypted_access_token, encrypted_refresh_token = COALESCE(excluded.encrypted_refresh_token, customer_oauth_connections.encrypted_refresh_token), status = 'ACTIVE', updated_at = excluded.updated_at`
    ).bind(connId, user.user_id, providerKey, "https://www.googleapis.com/auth/gmail.readonly", encAccess, encRefresh, body.expires_at || null, nowIso, nowIso).run();

    return jsonResp({ ok: true, connected: true, account_email: accountEmail || null, provider: providerKey, granted_scope: "https://www.googleapis.com/auth/gmail.readonly" }, 200, cors);
  }

  if (path === "/api/oauth/gmail/status" && method === "GET") {
    const { user, errorResp } = await requireCustomerAuth(request, env, cors);
    if (errorResp) return errorResp;
    const rawConns = (await env.RSI_DB.prepare(
      "SELECT connection_id, provider, granted_scope, status, updated_at FROM customer_oauth_connections WHERE user_id = ? AND (provider = 'google_gmail' OR provider LIKE 'google_gmail:%') AND status = 'ACTIVE' ORDER BY updated_at DESC"
    ).bind(user.user_id).all()).results || [];
    const connections = rawConns.map(c => ({
      connection_id: c.connection_id,
      provider: c.provider,
      email: String(c.provider || "").startsWith("google_gmail:") ? String(c.provider).slice("google_gmail:".length) : (user.google_email || user.verified_email || null),
      granted_scope: c.granted_scope,
      status: c.status,
      updated_at: c.updated_at
    }));
    const conn = connections[0] || null;
    const rawMsgs = (await env.RSI_DB.prepare(
      "SELECT message_row_id, gmail_message_id, gmail_thread_id, case_id, ticket_number, match_state, ai_classification, ai_summary_ar, sanitized_subject, reply_approved, received_at FROM gmail_monitored_messages WHERE user_id = ? ORDER BY created_at DESC LIMIT 100"
    ).bind(user.user_id).all()).results || [];
    const userCases = (await env.RSI_DB.prepare(
      "SELECT case_id, username, case_name FROM rsi_cases WHERE user_id = ? AND lifecycle_status != 'DELETED'"
    ).bind(user.user_id).all()).results || [];
    const caseNameById = Object.fromEntries(userCases.map(c => [c.case_id, c.username || c.case_name || null]));
    const msgs = rawMsgs.map(m => {
      const tagMatch = String(m.sanitized_subject || "").match(/^\[([^\]@\s]+@[^\]@\s]+)\]/i);
      return {
        ...m,
        account_username: m.case_id ? (caseNameById[m.case_id] || null) : null,
        inbox_email: tagMatch ? tagMatch[1].toLowerCase() : (conn?.email || null)
      };
    });
    const tickets = (await env.RSI_DB.prepare(
      "SELECT ticket_id, case_id, ticket_number, status, source, discovered_at FROM case_tickets WHERE user_id = ? ORDER BY discovered_at DESC LIMIT 100"
    ).bind(user.user_id).all()).results || [];
    return jsonResp({ ok: true, connected: connections.length > 0, connection: conn, connections, messages: msgs, tickets }, 200, cors);
  }

  if ((path === "/api/oauth/gmail/revoke" && method === "POST") || (path === "/api/oauth/gmail/disconnect" && method === "DELETE")) {
    const { user, errorResp } = await requireCustomerAuth(request, env, cors);
    if (errorResp) return errorResp;
    const body = method === "POST" ? await request.json().catch(() => ({})) : {};
    const connId = String(url.searchParams.get("connection_id") || body.connection_id || "").trim();
    const emailParam = String(url.searchParams.get("email") || body.email || "").trim().toLowerCase();
    if (connId) {
      await env.RSI_DB.prepare("DELETE FROM customer_oauth_connections WHERE connection_id = ? AND user_id = ?").bind(connId, user.user_id).run();
    } else if (emailParam) {
      await env.RSI_DB.prepare("DELETE FROM customer_oauth_connections WHERE provider = ? AND user_id = ?").bind(`google_gmail:${emailParam}`, user.user_id).run();
    } else {
      await env.RSI_DB.prepare("DELETE FROM customer_oauth_connections WHERE (provider = 'google_gmail' OR provider LIKE 'google_gmail:%') AND user_id = ?").bind(user.user_id).run();
    }
    return jsonResp({ ok: true, connected: false, disconnected: true }, 200, cors);
  }

  if (path === "/api/cases/tickets" && method === "POST") {
    const { user, errorResp } = await requireCustomerAuth(request, env, cors);
    if (errorResp) return errorResp;
    const body = await request.json().catch(() => ({}));
    const caseId = String(body.case_id || "").trim();
    const ticketNum = String(body.ticket_number || "").replace(/[^\dA-Za-z_-]/g, "").trim();
    if (!caseId || !ticketNum) return jsonResp({ ok: false, error: "case_id and ticket_number required." }, 400, cors);
    const owned = await env.RSI_DB.prepare("SELECT case_id FROM rsi_cases WHERE case_id = ? AND user_id = ?").bind(caseId, user.user_id).first();
    if (!owned) return jsonResp({ ok: false, error: "Case not found or access denied." }, 404, cors);
    const tid = "TKT-" + crypto.randomUUID();
    await env.RSI_DB.prepare(
      `INSERT INTO case_tickets (ticket_id, case_id, user_id, ticket_number, status, source, discovered_at, updated_at)
       VALUES (?, ?, ?, ?, 'CONFIRMED', 'USER', ?, ?)
       ON CONFLICT(case_id, ticket_number) DO UPDATE SET status = 'CONFIRMED', updated_at = excluded.updated_at`
    ).bind(tid, caseId, user.user_id, ticketNum, nowIso, nowIso).run();
    return jsonResp({ ok: true, case_id: caseId, ticket_number: ticketNum, status: "CONFIRMED" }, 200, cors);
  }

  if (path === "/api/oauth/gmail/sync" && method === "POST") {
    const { user, errorResp } = await requireCustomerAuth(request, env, cors);
    if (errorResp) return errorResp;
    const conn = await env.RSI_DB.prepare(
      "SELECT * FROM customer_oauth_connections WHERE user_id = ? AND (provider = 'google_gmail' OR provider LIKE 'google_gmail:%') AND status = 'ACTIVE' ORDER BY updated_at DESC LIMIT 1"
    ).bind(user.user_id).first();
    if (!conn) return jsonResp({ ok: false, error: "Gmail read-only connection not active.", code: "GMAIL_NOT_CONNECTED" }, 400, cors);

    const body = await request.json().catch(() => ({}));
    const rawMessages = Array.isArray(body.messages) ? body.messages : [];
    const userCases = (await env.RSI_DB.prepare("SELECT case_id, username, case_name FROM rsi_cases WHERE user_id = ? AND lifecycle_status != 'DELETED'").bind(user.user_id).all()).results || [];
    const knownTickets = (await env.RSI_DB.prepare("SELECT ticket_id, case_id, ticket_number, status FROM case_tickets WHERE user_id = ?").bind(user.user_id).all()).results || [];
    const knownCaseEmails = (await env.RSI_DB.prepare("SELECT case_id, lower(email_address) AS em FROM case_emails WHERE user_id = ?").bind(user.user_id).all().catch(() => ({ results: [] }))).results || [];
    const knownBillingEmails = (await env.RSI_DB.prepare("SELECT case_id, lower(payer_email) AS em FROM billing_records WHERE user_id = ? AND payer_email IS NOT NULL").bind(user.user_id).all().catch(() => ({ results: [] }))).results || [];

    const activeCaseHint = body.active_case && typeof body.active_case === "object" ? body.active_case : null;
    const activeCaseEmailsSet = new Set(
      (Array.isArray(activeCaseHint?.emails) ? activeCaseHint.emails : [])
        .map(e => String(e || "").trim().toLowerCase())
        .filter(Boolean)
    );
    const activeHintUsername = String(activeCaseHint?.username || "").replace(/^@+/, "").trim() || null;
    const defaultConnEmail = String(conn.provider || "").startsWith("google_gmail:")
      ? String(conn.provider).slice("google_gmail:".length).toLowerCase()
      : (user.google_email || user.verified_email || "");

    const tgSettings = await env.RSI_DB.prepare("SELECT * FROM customer_telegram_settings WHERE user_id = ?").bind(user.user_id).first().catch(() => null);
    let tgBotToken = null;
    if (tgSettings && tgSettings.is_enabled && tgSettings.notify_on_new_message && env.TOKEN_ENCRYPTION_KEY) {
      tgBotToken = await decryptSecret(tgSettings.encrypted_bot_token, env.TOKEN_ENCRYPTION_KEY).catch(() => null);
    }

    const synced = [];
    let skippedDuplicates = 0;
    let telegramNotificationsPrepared = 0;
    const telegramErrors = [];

    for (const msg of rawMessages.slice(0, 50)) {
      const gmailMsgId = String(msg.gmail_message_id || "").trim();
      if (!gmailMsgId) continue;

      // Rule 6: Deduplicate strictly on (user_id, gmail_message_id)
      const dup = await env.RSI_DB.prepare(
        "SELECT message_row_id FROM gmail_monitored_messages WHERE user_id = ? AND gmail_message_id = ?"
      ).bind(user.user_id, gmailMsgId).first();
      if (dup) {
        skippedDuplicates++;
        continue;
      }

      const threadId = String(msg.gmail_thread_id || "").trim() || null;
      const rawSubj = String(msg.subject || "").slice(0, 260);
      const subjEmailTag = rawSubj.match(/^\[([^\]@\s]+@[^\]@\s]+)\]/i);
      const explicitInbox = String(msg.inbox_email || "").trim().toLowerCase();
      const inboxEmail = (explicitInbox && explicitInbox !== "primary" && explicitInbox.includes("@"))
        ? explicitInbox
        : (subjEmailTag ? subjEmailTag[1].toLowerCase() : (defaultConnEmail || ""));

      let cleanSubject = redactSensitiveEmailText(rawSubj);
      if (inboxEmail && cleanSubject && !cleanSubject.toLowerCase().startsWith(`[${inboxEmail}]`)) {
        cleanSubject = `[${inboxEmail}] ${cleanSubject}`.slice(0, 260);
      } else if (inboxEmail && !cleanSubject) {
        cleanSubject = `[${inboxEmail}]`;
      }
      const cleanBody = redactSensitiveEmailText(String(msg.body || "").slice(0, 4000));
      const combinedText = `${cleanSubject}\n${cleanBody}`;

      const tktMatch = combinedText.match(/\b(?:ticket|request|case)\s*#?\s*(\d{6,12})\b/i) || combinedText.match(/#(\d{6,12})\b/);
      let foundTicket = tktMatch ? tktMatch[1] : null;

      let matchedCaseId = null;
      let matchState = "UNLINKED";
      let discoveredPrompt = false;

      // Rule 2: Registered confirmed ticket number auto-links directly
      if (foundTicket) {
        const reg = knownTickets.find(t => t.ticket_number === foundTicket && t.status === "CONFIRMED");
        if (reg) {
          matchedCaseId = reg.case_id;
          matchState = "CONFIRMED_TICKET";
        }
      }

      // Rule 4: Sequential follow-up reply in an existing linked thread links even without repeated username
      if (!matchedCaseId && threadId) {
        const priorThread = await env.RSI_DB.prepare(
          "SELECT case_id, ticket_number FROM gmail_monitored_messages WHERE user_id = ? AND gmail_thread_id = ? AND match_state = 'CONFIRMED_TICKET' LIMIT 1"
        ).bind(user.user_id, threadId).first();
        if (priorThread && priorThread.case_id) {
          matchedCaseId = priorThread.case_id;
          matchState = "CONFIRMED_TICKET";
          if (!foundTicket && priorThread.ticket_number) {
            foundTicket = priorThread.ticket_number;
          }
        }
      }

      // Rule 1, 3, & 5: Username-only match NEVER auto-attaches permanently -> ACCOUNT_LINKED_CANDIDATE requiring user confirmation!
      let candidateCaseHint = null;
      if (matchState !== "CONFIRMED_TICKET") {
        for (const c of userCases) {
          if (c.username && new RegExp(`\\b${c.username.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(combinedText)) {
            candidateCaseHint = c.case_id;
            matchState = "ACCOUNT_LINKED_CANDIDATE";
            if (foundTicket) {
              discoveredPrompt = true;
              await env.RSI_DB.prepare(
                `INSERT INTO case_tickets (ticket_id, case_id, user_id, ticket_number, status, source, discovered_at, updated_at)
                 VALUES (?, ?, ?, ?, 'CANDIDATE_REVIEW', 'GMAIL_DISCOVERY', ?, ?)
                 ON CONFLICT(case_id, ticket_number) DO NOTHING`
              ).bind("TKT-" + crypto.randomUUID(), c.case_id, user.user_id, foundTicket, nowIso, nowIso).run();
            }
            break;
          }
        }
      }

      // Rule 5b: Fallback match by receiving inbox email against saved case_emails / billing payer_email (candidate review only)
      if (matchState === "UNLINKED" && inboxEmail) {
        const emailCaseIds = new Set([
          ...knownCaseEmails.filter(r => r.em === inboxEmail).map(r => r.case_id),
          ...knownBillingEmails.filter(r => r.em === inboxEmail).map(r => r.case_id)
        ]);
        const validMatchedCases = userCases.filter(c => emailCaseIds.has(c.case_id));
        const preferred = validMatchedCases.find(c => c.case_id === activeCaseHint?.case_id) || (validMatchedCases.length === 1 ? validMatchedCases[0] : null);
        if (preferred) {
          candidateCaseHint = preferred.case_id;
          matchState = "ACCOUNT_LINKED_CANDIDATE";
          if (foundTicket) {
            discoveredPrompt = true;
            await env.RSI_DB.prepare(
              `INSERT INTO case_tickets (ticket_id, case_id, user_id, ticket_number, status, source, discovered_at, updated_at)
               VALUES (?, ?, ?, ?, 'CANDIDATE_REVIEW', 'GMAIL_DISCOVERY', ?, ?)
               ON CONFLICT(case_id, ticket_number) DO NOTHING`
            ).bind("TKT-" + crypto.randomUUID(), preferred.case_id, user.user_id, foundTicket, nowIso, nowIso).run();
          }
        }
      }

      const dbCaseId = matchedCaseId || candidateCaseHint || null;
      const matchedCaseObj = dbCaseId ? userCases.find(c => c.case_id === dbCaseId) : null;
      let displayUsername = matchedCaseObj?.username || null;
      if (!displayUsername && activeHintUsername) {
        const unameInMsg = new RegExp(`\\b${activeHintUsername.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(combinedText);
        if (unameInMsg || (inboxEmail && activeCaseEmailsSet.has(inboxEmail))) {
          displayUsername = activeHintUsername;
        }
      }

      const cls = classifyInboundRobloxEmail(combinedText);
      const rowId = "GM-" + crypto.randomUUID();
      await env.RSI_DB.prepare(
        `INSERT INTO gmail_monitored_messages
         (message_row_id, user_id, gmail_message_id, gmail_thread_id, case_id, ticket_number, match_state, ai_classification, ai_summary_ar, sanitized_subject, reply_approved, telegram_notified, received_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)`
      ).bind(
        rowId, user.user_id, gmailMsgId, threadId, dbCaseId,
        foundTicket, matchState, cls.code, cls.explanation_ar, cleanSubject,
        tgBotToken ? 1 : 0, msg.received_at || nowIso, nowIso
      ).run();

      if (tgBotToken && tgSettings?.chat_id && (matchState === "CONFIRMED_TICKET" || matchState === "ACCOUNT_LINKED_CANDIDATE" || !!foundTicket)) {
        telegramNotificationsPrepared++;
        const accountDisplay = displayUsername
          ? `@${displayUsername}`
          : (matchedCaseObj?.case_name || "غير محدد بعد (راجع البوابة لربطه بحساب)");
        const inboxDisplay = inboxEmail || "بريد غير محدد";
        const ticketDisplay = foundTicket ? `#${foundTicket}` : "غير مذكور";
        const linkStateAr = matchState === "CONFIRMED_TICKET"
          ? "مؤكد ومربوط بالتذكرة"
          : (matchState === "ACCOUNT_LINKED_CANDIDATE" ? "مرشح للربط (بانتظار تأكيدك)" : "غير مربوط بقضية بعد");
        const subjOnly = cleanSubject.replace(/^\[[^\]@\s]+@[^\]@\s]+\]\s*/, "").slice(0, 120);

        // Safe Telegram status alert only — NEVER sends bot tokens, cookies, OTPs, passwords, or raw email dumps
        const alertText = [
          "🔔 تنبيه رسالة دعم روبلوكس (Alber Opbr RSI)",
          `👤 الحساب الخاص بالرسالة: ${accountDisplay}`,
          `📧 البريد المستلم عليه الرسالة: ${inboxDisplay}`,
          `🎫 رقم التذكرة: ${ticketDisplay}`,
          `📌 وصلت لـ (المرحلة / النتيجة): ${cls.explanation_ar}`,
          `🔎 حالة التطابق: ${linkStateAr}`,
          subjOnly ? `📝 العنوان: ${subjOnly}` : "",
          "⚠️ راجع التفاصيل داخل البوابة قبل اعتماد أو إرسال أي رد."
        ].filter(Boolean).join("\n");

        if (env.RSI_DISABLE_OUTBOUND_TELEGRAM !== "true") {
          try {
            const tgRes = await fetch(`https://api.telegram.org/bot${tgBotToken}/sendMessage`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ chat_id: tgSettings.chat_id, text: alertText })
            });
            if (!tgRes.ok) {
              const tgErr = await tgRes.json().catch(() => ({}));
              telegramErrors.push(tgErr.description || `HTTP ${tgRes.status}`);
            }
          } catch (e) {
            telegramErrors.push(e?.message || "Telegram fetch failed");
          }
        }
      }

      synced.push({
        message_row_id: rowId,
        gmail_message_id: gmailMsgId,
        case_id: dbCaseId,
        account_username: displayUsername,
        inbox_email: inboxEmail || null,
        ticket_number: foundTicket,
        match_state: matchState,
        discovered_ticket_prompt: discoveredPrompt,
        ai_classification: cls.code,
        ai_summary_ar: cls.explanation_ar,
        requires_user_reply_approval: true,
        auto_sent: false
      });
    }

    return jsonResp({ ok: true, synced, skipped_duplicates: skippedDuplicates, telegram_notifications_triggered: telegramNotificationsPrepared, telegram_errors: telegramErrors }, 200, cors);
  }

  if (path === "/api/oauth/gmail/confirm-match" && method === "POST") {
    const { user, errorResp } = await requireCustomerAuth(request, env, cors);
    if (errorResp) return errorResp;
    const body = await request.json().catch(() => ({}));
    const rowId = String(body.message_row_id || "").trim();
    const caseId = String(body.case_id || "").trim();
    if (!rowId || !caseId) return jsonResp({ ok: false, error: "message_row_id and case_id required." }, 400, cors);
    const owned = await env.RSI_DB.prepare("SELECT case_id FROM rsi_cases WHERE case_id = ? AND user_id = ?").bind(caseId, user.user_id).first();
    if (!owned) return jsonResp({ ok: false, error: "Case not found or access denied." }, 404, cors);

    const msgRow = await env.RSI_DB.prepare("SELECT ticket_number FROM gmail_monitored_messages WHERE message_row_id = ? AND user_id = ?").bind(rowId, user.user_id).first();
    if (!msgRow) return jsonResp({ ok: false, error: "Monitored message not found." }, 404, cors);

    await env.RSI_DB.prepare("UPDATE gmail_monitored_messages SET case_id = ?, match_state = 'CONFIRMED_TICKET' WHERE message_row_id = ? AND user_id = ?").bind(caseId, rowId, user.user_id).run();
    if (msgRow.ticket_number) {
      await env.RSI_DB.prepare(
        `INSERT INTO case_tickets (ticket_id, case_id, user_id, ticket_number, status, source, discovered_at, updated_at)
         VALUES (?, ?, ?, ?, 'CONFIRMED', 'USER_CONFIRMED', ?, ?)
         ON CONFLICT(case_id, ticket_number) DO UPDATE SET status = 'CONFIRMED', updated_at = excluded.updated_at`
      ).bind("TKT-" + crypto.randomUUID(), caseId, user.user_id, msgRow.ticket_number, nowIso, nowIso).run();
    }
    return jsonResp({ ok: true, message_row_id: rowId, case_id: caseId, match_state: "CONFIRMED_TICKET" }, 200, cors);
  }

  if (path === "/api/oauth/gmail/approve-reply" && method === "POST") {
    const { user, errorResp } = await requireCustomerAuth(request, env, cors);
    if (errorResp) return errorResp;
    const body = await request.json().catch(() => ({}));
    if (body.explicit_user_approval !== true) {
      return jsonResp({ ok: false, error: "Explicit user approval required before generating a reply draft.", code: "HITL_APPROVAL_REQUIRED" }, 400, cors);
    }
    if (body.role === "buyer_pre" || Number(body.objective) === 2) {
      return jsonResp({ ok: false, error: "Support reply drafting disabled in Pre-Purchase ToS safety mode.", code: "TOS_PRE_PURCHASE_BLOCKED" }, 403, cors);
    }
    const rowId = String(body.message_row_id || "").trim();
    if (rowId) {
      await env.RSI_DB.prepare("UPDATE gmail_monitored_messages SET reply_approved = 1 WHERE message_row_id = ? AND user_id = ?").bind(rowId, user.user_id).run();
    }
    const uname = String(body.username || "").replace(/^@+/, "").trim();
    const draft = `Hello Roblox Support, regarding account${uname ? " @" + uname : ""}, I am providing the verified ownership details on file and kindly request confirmation of the next step. Thank you.`.slice(0, 650);
    return jsonResp({ ok: true, draft, char_count: draft.length, auto_sent: false }, 200, cors);
  }

  // ── 7. ENCRYPTED PER-USER TELEGRAM SETTINGS (/api/me/telegram) ───────────────
  if (path === "/api/me/telegram" && method === "GET") {
    const { user, errorResp } = await requireCustomerAuth(request, env, cors);
    if (errorResp) return errorResp;
    const tg = await env.RSI_DB.prepare(
      "SELECT chat_id, is_enabled, notify_on_new_message, updated_at FROM customer_telegram_settings WHERE user_id = ?"
    ).bind(user.user_id).first();
    return jsonResp({ ok: true, configured: !!tg, settings: tg || null }, 200, cors);
  }

  if (path === "/api/me/telegram" && method === "POST") {
    const { user, errorResp } = await requireCustomerAuth(request, env, cors);
    if (errorResp) return errorResp;
    if (!env.TOKEN_ENCRYPTION_KEY) {
      return jsonResp({ ok: false, error: "TOKEN_ENCRYPTION_KEY not configured on Worker.", code: "ENCRYPTION_UNCONFIGURED" }, 503, cors);
    }
    const body = await request.json().catch(() => ({}));
    const botToken = String(body.bot_token || "").trim();
    const chatId = String(body.chat_id || "").trim();
    if (!botToken || !chatId) return jsonResp({ ok: false, error: "bot_token and chat_id are required." }, 400, cors);
    const encBot = await encryptSecret(botToken, env.TOKEN_ENCRYPTION_KEY);
    await env.RSI_DB.prepare(
      `INSERT INTO customer_telegram_settings (user_id, encrypted_bot_token, chat_id, is_enabled, notify_on_new_message, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET encrypted_bot_token = excluded.encrypted_bot_token, chat_id = excluded.chat_id, is_enabled = excluded.is_enabled, notify_on_new_message = excluded.notify_on_new_message, updated_at = excluded.updated_at`
    ).bind(user.user_id, encBot, chatId, body.is_enabled === false ? 0 : 1, body.notify_on_new_message === false ? 0 : 1, nowIso).run();
    return jsonResp({ ok: true, configured: true, chat_id: chatId, is_enabled: body.is_enabled === false ? 0 : 1 }, 200, cors);
  }

  if (path === "/api/me/telegram/test" && method === "POST") {
    const { user, errorResp } = await requireCustomerAuth(request, env, cors);
    if (errorResp) return errorResp;
    if (!env.TOKEN_ENCRYPTION_KEY) {
      return jsonResp({ ok: false, error: "TOKEN_ENCRYPTION_KEY not configured on Worker.", code: "ENCRYPTION_UNCONFIGURED" }, 503, cors);
    }
    const tg = await env.RSI_DB.prepare(
      "SELECT encrypted_bot_token, chat_id FROM customer_telegram_settings WHERE user_id = ?"
    ).bind(user.user_id).first();
    if (!tg || !tg.encrypted_bot_token || !tg.chat_id) {
      return jsonResp({ ok: false, error: "Telegram settings are not configured yet.", code: "TELEGRAM_NOT_CONFIGURED" }, 400, cors);
    }
    const botToken = await decryptSecret(tg.encrypted_bot_token, env.TOKEN_ENCRYPTION_KEY).catch(() => null);
    if (!botToken) return jsonResp({ ok: false, error: "Failed to decrypt Telegram bot token." }, 500, cors);
    if (env.RSI_DISABLE_OUTBOUND_TELEGRAM === "true") {
      return jsonResp({ ok: true, simulated: true, chat_id: tg.chat_id }, 200, cors);
    }
    const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: tg.chat_id,
        text: "✅ Alber Opbr × RSI: تم ربط بوت تيليجرام بنجاح! ستصلك التنبيهات هنا عند رصد ردود دعم روبلوكس."
      })
    });
    const tgJson = await tgRes.json().catch(() => ({}));
    if (!tgRes.ok || !tgJson.ok) {
      return jsonResp({ ok: false, error: tgJson.description || `Telegram API error (${tgRes.status})`, code: "TELEGRAM_SEND_FAILED" }, 400, cors);
    }
    return jsonResp({ ok: true, sent: true, chat_id: tg.chat_id }, 200, cors);
  }

  if (path === "/api/me/telegram" && method === "DELETE") {
    const { user, errorResp } = await requireCustomerAuth(request, env, cors);
    if (errorResp) return errorResp;
    await env.RSI_DB.prepare("DELETE FROM customer_telegram_settings WHERE user_id = ?").bind(user.user_id).run();
    return jsonResp({ ok: true, configured: false }, 200, cors);
  }

  // ── 8. PER-USER SAVED DEVICE MAC ADDRESSES (/api/me/macs) ───────────────────
  if (path === "/api/me/macs" && method === "GET") {
    const { user, errorResp } = await requireCustomerAuth(request, env, cors);
    if (errorResp) return errorResp;
    await ensureDeviceMacsTable(env.RSI_DB);
    const macs = (await env.RSI_DB.prepare(
      "SELECT mac_id, normalized_mac, raw_mac, label, created_at, updated_at FROM customer_device_macs WHERE user_id = ? ORDER BY updated_at DESC LIMIT 50"
    ).bind(user.user_id).all()).results || [];
    return jsonResp({ ok: true, macs }, 200, cors);
  }

  if (path === "/api/me/macs" && method === "POST") {
    const { user, errorResp } = await requireCustomerAuth(request, env, cors);
    if (errorResp) return errorResp;
    await ensureDeviceMacsTable(env.RSI_DB);
    const body = await request.json().catch(() => ({}));
    const rawInputs = [];
    if (Array.isArray(body.macs)) rawInputs.push(...body.macs);
    if (body.mac) rawInputs.push(...String(body.mac).split(/[\n,;]+/));

    const label = body.label ? String(body.label).trim().slice(0, 60) : null;
    const saved = [];
    const invalid = [];

    for (const item of rawInputs) {
      const rawStr = String(item || "").trim();
      if (!rawStr) continue;
      const norm12 = rawStr.replace(/[:\-\s]/g, "").toUpperCase();
      if (!/^[0-9A-F]{12}$/.test(norm12)) {
        invalid.push(rawStr);
        continue;
      }
      const macId = "MAC-" + crypto.randomUUID();
      await env.RSI_DB.prepare(
        `INSERT INTO customer_device_macs (mac_id, user_id, normalized_mac, raw_mac, label, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id, normalized_mac) DO UPDATE SET raw_mac = excluded.raw_mac, label = COALESCE(excluded.label, customer_device_macs.label), updated_at = excluded.updated_at`
      ).bind(macId, user.user_id, norm12, rawStr, label, nowIso, nowIso).run();
      saved.push(norm12);
    }

    if (!saved.length && invalid.length) {
      return jsonResp({ ok: false, error: "Invalid MAC address format; expected 12 hex characters (e.g. 00:1A:2B:3C:4D:5E or 00155D80AB34).", invalid }, 400, cors);
    }

    const macs = (await env.RSI_DB.prepare(
      "SELECT mac_id, normalized_mac, raw_mac, label, created_at, updated_at FROM customer_device_macs WHERE user_id = ? ORDER BY updated_at DESC LIMIT 50"
    ).bind(user.user_id).all()).results || [];
    return jsonResp({ ok: true, saved, invalid, macs }, 200, cors);
  }

  if (path === "/api/me/macs" && method === "DELETE") {
    const { user, errorResp } = await requireCustomerAuth(request, env, cors);
    if (errorResp) return errorResp;
    await ensureDeviceMacsTable(env.RSI_DB);
    const macId = String(url.searchParams.get("mac_id") || "").trim();
    const macVal = String(url.searchParams.get("mac") || "").replace(/[:\-\s]/g, "").toUpperCase();
    if (macId) {
      await env.RSI_DB.prepare("DELETE FROM customer_device_macs WHERE mac_id = ? AND user_id = ?").bind(macId, user.user_id).run();
    } else if (macVal) {
      await env.RSI_DB.prepare("DELETE FROM customer_device_macs WHERE normalized_mac = ? AND user_id = ?").bind(macVal, user.user_id).run();
    } else {
      await env.RSI_DB.prepare("DELETE FROM customer_device_macs WHERE user_id = ?").bind(user.user_id).run();
    }
    const macs = (await env.RSI_DB.prepare(
      "SELECT mac_id, normalized_mac, raw_mac, label, created_at, updated_at FROM customer_device_macs WHERE user_id = ? ORDER BY updated_at DESC LIMIT 50"
    ).bind(user.user_id).all()).results || [];
    return jsonResp({ ok: true, macs }, 200, cors);
  }

  return jsonResp({ ok: false, error: "Unknown RSI API route" }, 404, cors);
}

async function ensureDeviceMacsTable(db) {
  try {
    await db.prepare(
      `CREATE TABLE IF NOT EXISTS customer_device_macs (
        mac_id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        normalized_mac TEXT NOT NULL,
        raw_mac TEXT NOT NULL,
        label TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE(user_id, normalized_mac)
      )`
    ).run();
  } catch (_) {}
}
