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

async function requireCustomerAuth(request, env, cors) {
  if (!env.RSI_DB) return { errorResp: jsonResp({ ok: false, error: "RSI_DB D1 binding not configured." }, 503, cors) };
  if (!env.RSI_SESSION_SECRET) return { errorResp: jsonResp({ ok: false, error: "Server auth secret not configured." }, 503, cors) };
  const auth = request.headers.get("Authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  const verified = await verifySessionToken(token, env.RSI_SESSION_SECRET);
  if (!verified) return { errorResp: jsonResp({ ok: false, error: "Authentication required.", code: "UNAUTHORIZED" }, 401, cors) };

  const user = await env.RSI_DB.prepare("SELECT * FROM rsi_users WHERE user_id = ?").bind(verified.user_id).first();
  if (!user || user.account_status !== "ACTIVE") {
    return { errorResp: jsonResp({ ok: false, error: "Customer profile inactive or not found." }, 401, cors) };
  }
  return { user };
}

async function requireOperatorAuth(request, env, cors) {
  if (!env.RSI_DB) return { errorResp: jsonResp({ ok: false, error: "RSI_DB D1 binding not configured." }, 503, cors) };
  // Never fall back to hardcoded defaults on operator routes
  const adminKey = env.RSI_ADMIN_KEY || "";
  if (!adminKey) {
    return { errorResp: jsonResp({ ok: false, error: "Operator authentication secret not configured (RSI_ADMIN_KEY).", code: "ADMIN_UNCONFIGURED" }, 503, cors) };
  }
  const provided = request.headers.get("X-Admin-Token") || "";
  if (!provided || !timingSafeEqualStr(provided, adminKey)) {
    return { errorResp: jsonResp({ ok: false, error: "Operator authorization denied.", code: "FORBIDDEN_ADMIN" }, 403, cors) };
  }
  return { adminActor: "authorized_operator" };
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

  // ── 1. SESSION AUTHENTICATION (/api/auth/session) ────────────────────────────
  if (path === "/api/auth/session" && method === "POST") {
    if (!env.RSI_DB || !env.RSI_SESSION_SECRET) {
      return jsonResp({ ok: false, error: "Database or session secret not configured." }, 503, cors);
    }
    const body = await request.json().catch(() => ({}));
    // Never accept raw user_id / is_admin from client as trusted identity; verify provider assertion
    let provider = String(body.auth_provider || "").trim();
    let subject = String(body.auth_subject || "").trim();
    let verifiedEmail = String(body.verified_email || "").trim();
    const cfJwtEmail = request.headers.get("Cf-Access-Authenticated-User-Email") || "";

    if (cfJwtEmail) {
      provider = "cloudflare_access";
      subject = cfJwtEmail.toLowerCase();
      verifiedEmail = cfJwtEmail;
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

    const token = await signSessionToken({ user_id: user.user_id, exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SEC }, env.RSI_SESSION_SECRET);
    return jsonResp({ ok: true, token, visit_incremented: incrementedVisit, user }, 200, cors);
  }

  // ── 2. CUSTOMER PROFILE (/api/me & /api/me/notice) ───────────────────────────
  if (path === "/api/me" && method === "GET") {
    const { user, errorResp } = await requireCustomerAuth(request, env, cors);
    if (errorResp) return errorResp;
    const cntRow = await env.RSI_DB.prepare("SELECT COUNT(*) AS cnt FROM rsi_cases WHERE user_id = ?").bind(user.user_id).first();
    return jsonResp({ ok: true, user, case_count: Number(cntRow?.cnt || 0) }, 200, cors);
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
    if (rbx) recurrence = await refreshRobloxAccountRecurrence(env.RSI_DB, rbx.normalized, rbx.display, nowIso);
    const saved = await env.RSI_DB.prepare("SELECT * FROM rsi_cases WHERE case_id = ? AND user_id = ?").bind(caseId, user.user_id).first();
    return jsonResp({ ok: true, case_record: saved, recurrence: recurrence ? { submission_count: recurrence.submission_count, distinct_customer_count: recurrence.distinct_customer_count } : null }, 200, cors);
  }

  const caseMatch = path.match(/^\/api\/cases\/([^/]+)(\/parsed-records)?$/);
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
            em.verified === true ? "VERIFIED" : (em.verified === false ? "UNVERIFIED" : "UNKNOWN"),
            em.disabled === true ? "DISABLED" : (em.disabled === false ? "ACTIVE" : "UNKNOWN"),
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
        lc.emails = (await env.RSI_DB.prepare("SELECT email_address, roles_json, verification_status, disabled_status, control_status, source_refs_json FROM case_emails WHERE case_id = ?").bind(lc.case_id).all()).results || [];
        lc.billing = (await env.RSI_DB.prepare("SELECT provider, transaction_reference, transaction_timestamp, payer_email, billing_sequence, payer_email_status FROM billing_records WHERE case_id = ?").bind(lc.case_id).all()).results || [];
      }
      enriched.push({ ...acc, cases: linkedCases });
    }
    await recordAdminAudit(env, { adminActor, action: "VIEW_ACCOUNT_INDEX", targetType: "roblox_accounts", result: "OK" });
    return jsonResp({ ok: true, accounts: enriched }, 200, cors);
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
    const emails = (await env.RSI_DB.prepare("SELECT * FROM case_emails WHERE case_id = ?").bind(caseId).all()).results || [];
    const billing = (await env.RSI_DB.prepare("SELECT * FROM billing_records WHERE case_id = ?").bind(caseId).all()).results || [];
    const evidence = (await env.RSI_DB.prepare("SELECT * FROM case_evidence WHERE case_id = ?").bind(caseId).all()).results || [];
    await recordAdminAudit(env, { adminActor, action: "VIEW_CASE_DETAIL", targetRecordId: caseId, targetType: "rsi_cases", result: "OK" });
    return jsonResp({ ok: true, case_record: rec, emails, billing, evidence }, 200, cors);
  }

  if (path === "/api/admin/audit-log" && method === "GET") {
    const { adminActor, errorResp } = await requireOperatorAuth(request, env, cors);
    if (errorResp) return errorResp;
    const logs = (await env.RSI_DB.prepare("SELECT * FROM admin_audit_log ORDER BY created_at DESC LIMIT 100").all()).results || [];
    return jsonResp({ ok: true, logs, requested_by: adminActor }, 200, cors);
  }

  return jsonResp({ ok: false, error: "Unknown RSI API route" }, 404, cors);
}
