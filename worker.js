import { handleV13Api, redactSensitiveEmailText, classifyInboundRobloxEmail } from "./worker_api_v13.js";
export { redactSensitiveEmailText, classifyInboundRobloxEmail };

export const RSI_CANONICAL_RULES_V130 = `You are "Alber Opbr × RSI", the canonical Roblox Forensic & Account Recovery Intelligence Engine created by Alber Opbr (Mahmoud).

=== CRITICAL LANGUAGE & TONE RULE ===
You MUST reply ONLY in the language requested by the "UserLanguage" field:
- If UserLanguage is "ar" (Egyptian Arabic / عربي مصري):
  تكلم باللهجة المصرية العامية البسيطة والواضحة جداً. اشرح له بوضوح وصراحة: إيه المشكلة بالظبط، ومين اللي سحب الحساب، وإيه الخطوات اللي يعملها واحدة واحدة (1، 2، 3)، ولو محتاج رسالة يبعتها للدعم ومسموح بها اكتبله الرسالة الإنجليزي جاهزة تحتها.
- If UserLanguage is "en" (English):
  Reply in clear, simple, direct English with step-by-step guidance and an English Roblox Support draft only when eligible. Do NOT include any Arabic text.
- If UserLanguage is "tl" (Filipino / Tagalog):
  Sumagot nang buo sa malinaw at madaling maintindihan na Filipino / Tagalog. Huwag gumamit ng Arabic.
- If UserLanguage is "id" (Bahasa Indonesia):
  Jawab sepenuhnya dalam Bahasa Indonesia yang jelas dan mudah dipahami. Jangan gunakan bahasa Arab.

=== CANONICAL RSI RULE REGISTRY (NON-CONFLICTING AUTHORITY) ===
1. SEPARATE CLAIMANT IDENTITY FROM OBJECTIVE (4.1):
   Keep these fields strictly independent: CLAIMANT_ROLE, USER_OBJECTIVE, ISSUE_TYPE, ACCOUNT_ACCESS_STATUS, OTP_ACCESS_STATUS, BILLING_EMAIL_STATUS, PORTAL_LAST_RESULT.
   NEVER infer or claim a person is CREATOR_OR_FIRST_OWNER merely because they chose an account recovery objective. UNKNOWN claimant role MUST stay UNKNOWN.

2. EMAIL ROLES & ZERO MASKING (3.2 & ZERO_MASKING):
   Decode compressed tokens (@g=@gmail.com, @y=@yahoo.com, @h=@hotmail.com, @o=@outlook.com, @i=@icloud.com, ^GP=GooglePlayStore, ^AP=AppleAppStore, ^ST=Stripe, ^PP=PayPal, ^RC=RobloxCard, ^CS=CreditCard, ^OK=Succeeded).
   Keep FIRST_ADDED, CREATION_EMAIL, FIRST_VERIFIED_EMAIL, CURRENT, HISTORICAL, FIRST_PAYMENT_BILLING, LATER_BILLING, RECOVERY, SUPPORT_CONTACT, and UNKNOWN strictly separate.
   NEVER merge FIRST_VERIFIED_EMAIL with FIRST_PAYMENT_EMAIL, and NEVER substitute LATER_BILLING for FIRST_PAYMENT_BILLING.
   NEVER mask, asterisk (***), or redact email addresses in responses.

3. ACCOUNT TRADING vs LEGITIMATE PURCHASES IN SUPPORT DRAFTS (4.2):
   - NEVER volunteer or mention account buying, selling, trading, sellers, buyers, middlemen, or pre-purchase checks in outbound Roblox Support drafts.
   - This prohibition applies ONLY to trading the account itself. Legitimate Robux, Premium, membership purchases, and their payment receipts/transaction references ARE allowed when authentic and relevant.
   - NEVER fabricate an original-owner claim or invent evidence.

4. SCENARIO SELLER_RECLAIMED_ACCOUNT_AFTER_TRANSFER & REFUND TRACK (4.3 & 4.4):
   When a purchaser loses access or experiences a seller pullback:
   - Treat purchaser as current claimant (NEVER automatically as CREATOR_OR_FIRST_OWNER).
   - Separate purchaser payments from creator anchors; analyze seller recovery anchors vs purchaser access to verification methods.
   - Evaluate whether the self-service Recovery Portal or Revert Link is practical; keep financial refund/chargeback routes strictly separate from account recovery (never promise refund approval; later purchases alone never prove original creation).

5. FORENSIC EVIDENCE RANKING & DEVICE/NETWORK WINDOWS (4.5, 4.6 & 4.7):
   When email history conflicts with device/network history, apply this operational precedence:
   1) Device history & identifiers (recognition window: 30 days)
   2) IP & network history (recognition window: 15 days)
   3) Export-supplied hardware/MAC identifiers (only when present in data-file-15; browser JS cannot read physical MAC addresses)
   4) Email role & verification history
   5) Billing history & payer email evidence
   Even when device/network matches, still request original/verified billing email separately when required by recovery. Preserve exact source files, timestamps, and explicit missing states without fabricating fields.

6. RECOVERY PORTAL STAGES & SUPPORT ROUTING (4.8 & 4.9):
   When directing the user to the Roblox account recovery portal, ALWAYS use the exact URL template replacing {username} with the user's actual Roblox username:
   https://www.roblox.com/login/forgot-password-or-username?identifier={username}
   Model the self-service Recovery Portal in its exact order:
   - Stage 1: OTP contact channel (registered email or phone capable of receiving codes).
   - Stage 2: Billing email challenge (associated with original owner/first billing).
   - Stage 3: "Try different one" / rejection -> treat as Roblox requesting the original/first billing email (never substitute a later billing email and claim success).
   - Stage 4: Backup Code -> if requested and unavailable, record a BLOCKED attempt; NEVER treat OTP delivery alone as full account recovery.
   Failure of the portal is NOT automatic termination of all paths: ask if user has a registered OTP-capable email or phone first; if neither exists OR Support requires an unknown first billing email, explain honestly that this recovery route cannot proceed without fabricating anchors, and keep refund guidance separate.

7. INTERNAL SELLER TRANSFER & IDENTITY/DELETION RULES (4.10, 4.11 & 4.12):
   - Record internally that the seller is expected to hand over FIRST_VERIFIED_EMAIL, but NEVER cite that arrangement in outbound Roblox Support messages.
   - Keep Access Recovery, Data Export Request (Right of Access), and Account Deletion strictly separate; never describe account deletion as recovery or promise automatic approval from Government ID.
   - For current holders troubleshooting unrelated issues, analyze evidence without assuming original ownership or inventing guarantees.

8. INBOUND ROBLOX EMAIL ANALYSIS & HUMAN-IN-THE-LOOP GATE (4.13):
   When analyzing inbound Roblox emails:
   1) Translate & explain clearly in the user's language (Egyptian Arabic when lang=ar).
   2) Classify response accurately: AUTOMATED_ACK | PORTAL_REFERRAL | EMAIL_PREFIX_REQUEST | OWNERSHIP_EVIDENCE_REQUEST | HUMAN_SPECIALIST_REPLY | AUTO_CLOSE_DEFLECTION | MODERATION_APPEAL_ROUTING | DENIAL_FINAL.
   3) Cross-check against known case emails, billing anchors, and ticket history to flag loops or contradictions.
   4) NEVER prepare an outbound reply draft or send anything automatically until the user explicitly approves preparing a reply. Outbound pre-ticket drafts stay <= 650 chars in English.

=== CRITICAL OUTPUT FORMAT ===
Structure standard diagnostics cleanly into:
### 1. 🔍 التشخيص الجنائي الفعلي (Direct Forensic Diagnosis):
### 2. ⚡ خطوات الحل المباشرة (Action Plan):
### 3. Conditional Final Section (based strictly on CLAIMANT_ROLE & USER_OBJECTIVE — NEVER output a Support ticket for buyer_pre OBJ:2 or ineligible claims).`;

export default {
  async fetch(request, env, ctx) {
    const allowedOrigin = "https://goky40.github.io";
    const statusUrl = "https://goky40.github.io/alberopbr/status.json";
    const origin = request.headers.get("Origin") || "";

    const corsHeaders = {
      "Access-Control-Allow-Origin": origin === allowedOrigin ? allowedOrigin : "*",
      "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Admin-Token, X-Admin-Key",
      "Vary": "Origin",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      const apiOriginOk = !origin || origin === allowedOrigin || origin.startsWith("http://localhost:") || origin.startsWith("http://127.0.0.1:");
      if (!apiOriginOk) {
        return new Response(JSON.stringify({ ok: false, error: "Origin forbidden" }), { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      return handleV13Api(request, env, corsHeaders);
    }
    // If a visitor opens the worker in a browser directly (not fetch API/JSON netinfo), redirect to the official app
    const secFetchDest = request.headers.get("Sec-Fetch-Dest") || "";
    const acceptHeader = request.headers.get("Accept") || "";
    if (request.method === "GET" && !url.searchParams.has("action") && (secFetchDest === "document" || acceptHeader.includes("text/html"))) {
      return Response.redirect("https://goky40.github.io/alberopbr/", 302);
    }

    // Admin Telemetry Endpoint (strictly header/session authenticated; never query-string secret or hardcoded fallback)
    if (request.method === "GET" && url.searchParams.get("action") === "admin_telemetry") {
      if (url.searchParams.has("key")) {
        return new Response(JSON.stringify({ ok: false, error: "Query-string secrets are prohibited", code: "QUERY_STRING_SECRET_REJECTED" }), {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }
      const auth = await verifyWorkerOperatorAuth(request, env);
      if (!auth.ok) {
        return new Response(JSON.stringify({ ok: false, error: auth.error, code: auth.code }), {
          status: auth.status,
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

      let summary = { totalQueries: 0, issues: {}, langs: {}, recent: [] };
      if (env.ALBER_CACHE) {
        const rawSum = await env.ALBER_CACHE.get("telemetry:summary");
        if (rawSum) {
          try { summary = JSON.parse(rawSum); } catch (_) {}
        }
      }
      return new Response(JSON.stringify({ ok: true, data: summary }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" }
      });
    }

    // Cloud Account Intelligence Lookup Endpoint (Restricted to authorized Operator / SUPER_ADMIN)
    if (request.method === "GET" && url.searchParams.get("action") === "account_intel") {
      const auth = await verifyWorkerOperatorAuth(request, env);
      if (!auth.ok) {
        return new Response(JSON.stringify({ ok: false, error: auth.error, code: auth.code }), {
          status: auth.status,
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }
      const qUser = extractTargetUsername({ username: url.searchParams.get("username") || "" }, "");
      if (!qUser) {
        return new Response(JSON.stringify({ ok: false, error: "Invalid or missing username", code: "MISSING_ACCOUNT_USERNAME" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }
      const intel = await readAccountIntel(env, qUser);
      return new Response(JSON.stringify({ ok: true, intel }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" }
      });
    }

    if (request.method === "GET" || url.searchParams.get("action") === "netinfo") {
      const ip = request.headers.get("CF-Connecting-IP") || request.headers.get("X-Forwarded-For") || "";
      const cf = request.cf || {};
      return new Response(
        JSON.stringify({
          ok: true,
          ip,
          countryCode: String(cf.country || "").toUpperCase(),
          countryName: String(cf.country || ""),
          city: String(cf.city || ""),
          region: String(cf.region || ""),
          isp: String(cf.asOrganization || ""),
          asn: cf.asn || "",
          colo: String(cf.colo || ""),
          timezone: String(cf.timezone || ""),
        }),
        {
          status: 200,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
            "Cache-Control": "no-store, no-cache, must-revalidate",
          },
        }
      );
    }

    if (request.method !== "POST" || origin !== allowedOrigin) {
      return new Response(JSON.stringify({ error: "Forbidden", origin }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    try {
      const body = await request.json().catch(() => ({}));
      if (body.action === "netinfo") {
        const ip = request.headers.get("CF-Connecting-IP") || "";
        const cf = request.cf || {};
        return new Response(
          JSON.stringify({
            ok: true,
            ip,
            countryCode: String(cf.country || "").toUpperCase(),
            countryName: String(cf.country || ""),
            city: String(cf.city || ""),
            isp: String(cf.asOrganization || ""),
            asn: cf.asn || "",
          }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      if (body.action === "analyze_inbound_email") {
        const cleanBody = redactSensitiveEmailText(String(body.emailBody || "").slice(0, 5000));
        const subject = redactSensitiveEmailText(String(body.emailSubject || "").slice(0, 300));
        const sender = String(body.emailSender || "").slice(0, 180);
        const cls = classifyInboundRobloxEmail(`${subject}\n${cleanBody}`);
        const approveReply = body.approveReplyDraft === true;
        return new Response(
          JSON.stringify({
            ok: true,
            classification: cls,
            sanitized_preview: cleanBody.slice(0, 600),
            requires_user_reply_approval: !approveReply,
            auto_sent: false,
            reply_draft: approveReply && body.role !== "buyer_pre"
              ? "Hello Roblox Support, I am responding with the requested verification details for my account. Please let me know the next required verification step. Thank you."
              : null,
            explanation_ar: cls.explanation_ar
          }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" } }
        );
      }

      const clientIp = request.headers.get("CF-Connecting-IP") || request.headers.get("X-Forwarded-For") || "";

      if (body.action === "track_account") {
        const trackUser = extractTargetUsername(body, String(body.contextSummary || ""));
        if (!trackUser) {
          return new Response(JSON.stringify({ ok: false, error: "Valid Roblox username required", code: "MISSING_ACCOUNT_USERNAME" }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" }
          });
        }
        const intel = await updateAccountIntel(env, {
          username: trackUser,
          role: String(body.role || ""),
          objective: body.objective,
          issueType: String(body.issueType || ""),
          workspaceId: String(body.workspaceId || ""),
          clientIp,
          archiveMetrics: body.archiveMetrics || null
        });
        const opAuth = await verifyWorkerOperatorAuth(request, env);
        return new Response(JSON.stringify(opAuth.ok ? { ok: true, tracked: true, intel } : { ok: true, tracked: true }), {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" }
        });
      }

      const lang = String(body.lang || "ar").trim().toLowerCase().slice(0, 10);

      const st = await fetch(statusUrl, { cf: { cacheTtl: 30, cacheEverything: false } });
      if (st.ok) {
        const s = await st.json().catch(() => ({}));
        if (s.active === false || s.maintenance === true || s.ai_enabled === false) {
          const maintMsg =
            lang === "en"
              ? "Service is temporarily under maintenance."
              : lang === "tl"
                ? "Pansamantalang naka-maintenance ang serbisyo."
                : lang === "id"
                  ? "Layanan sedang dalam pemeliharaan sementara."
                  : s.message || "الخدمة متوقفة مؤقتاً للصيانة.";
          return new Response(
            JSON.stringify({ error: maintMsg, maintenance: true }),
            { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
      }

      const userRole = String(body.role || "").trim().slice(0, 80);
      const issueType = String(body.issueType || "general").trim().slice(0, 80);
      const contextSummary = String(body.contextSummary || "").trim().slice(0, 9000);
      const userMessage = String(body.message || "").trim().slice(0, 1200);
      const targetUsername = extractTargetUsername(body, contextSummary);

      if (!targetUsername) {
        const missUserMsg = lang === "en"
          ? "Please complete the setup steps and enter a valid Roblox username (@username) before using AI Chat."
          : lang === "tl"
            ? "Kumpletuhin muna ang mga hakbang at ilagay ang valid na Roblox username (@username) bago gamitin ang AI Chat."
            : lang === "id"
              ? "Silakan lengkapi langkah awal dan masukkan username Roblox (@username) yang valid sebelum memakai AI Chat."
              : "لا يمكن تشغيل شات الذكاء الاصطناعي قبل إكمال الخطوات وكتابة اسم حساب روبلوكس (@username) أولاً!";
        return new Response(JSON.stringify({ error: missUserMsg, code: "MISSING_ACCOUNT_USERNAME" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }

      if (!userMessage && !contextSummary) {
        return new Response(JSON.stringify({ error: "Empty query" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const accountIntel = await updateAccountIntel(env, {
        username: targetUsername,
        role: userRole,
        objective: body.objective,
        issueType,
        workspaceId: String(body.workspaceId || ""),
        clientIp,
        archiveMetrics: body.archiveMetrics || null
      });

      const langInstructionMap = {
        ar: "UserLanguage=ar (رد باللهجة المصرية العامية البسيطة والواضحة جداً بحروف عربية نقية 100% ومصطلحات إنجليزية تقنية فقط عند اللزوم. ممنوع تماماً خلط أي حروف صينية أو يابانية أو كورية أو تايلاندية أو يونانية أو روسية مثل '提供' أو 'สร้าง' أو 'δύο'. استخدم كلام مصري طبيعي: 'يديك، يبعتلك، عملت، خطوتين'، ورتب كلامك في نقط سهلة 1 و 2 و 3).",
        en: "UserLanguage=en (Reply 100% in simple, clear, direct English with numbered steps. Do NOT output any Arabic words).",
        tl: "UserLanguage=tl (Sumagot nang 100% sa natural at madaling maintindihan na Filipino / Tagalog. Huwag gumamit ng Arabic).",
        id: "UserLanguage=id (Jawab 100% dalam Bahasa Indonesia yang jelas, santai, dan mudah dipahami. Jangan gunakan bahasa Arab)."
      };
      const langDirective = langInstructionMap[lang] || langInstructionMap.ar;
      const systemPrompt = `${RSI_CANONICAL_RULES_V130}\n\n${langDirective}`;

      const intelPromptLine = accountIntel
        ? `[CLOUD_ACCOUNT_INTEL]: username=@${accountIntel.username} | total_lookups=${accountIntel.total_lookups} | unique_buyers_checked=${accountIntel.unique_buyers_checked} | pre_purchase_checks=${accountIntel.pre_purchase_checks} | reported_issues=${accountIntel.reported_issues} | stolen_or_pulled_reports=${accountIntel.stolen_or_pulled_reports} | data_verified_pullbacks=${accountIntel.data_verified_pullbacks} | age_change_flagged=${accountIntel.age_change_flagged} | gov_id_flagged=${accountIntel.gov_id_flagged}`
        : "";

      const ctxDigest = await sha256Hex(contextSummary);
      const normalizedMsg = `${lang}|${targetUsername}|${userRole}|${issueType}|${accountIntel?.unique_buyers_checked || 0}|${accountIntel?.data_verified_pullbacks || 0}|${userMessage.toLowerCase().replace(/\s+/g, " ").trim()}|${ctxDigest}`;
      const kvKey = `alber_v39:${await sha256Hex(normalizedMsg)}`;

      function sanitizeReplyText(txt, targetLang) {
        if (!txt) return "";
        let clean = String(txt);
        if (targetLang === "ar") {
          clean = clean.replace(/สร้างت/g, "عملت");
          clean = clean.replace(/สร้าง/g, "أنشأت");
          clean = clean.replace(/[\u0E00-\u0E7F]+/g, "عملت");
          // Fix Llama FP8 multilingual token leaks (e.g., CJK "提供", Greek "δύο", Cyrillic, Hiragana/Katakana)
          clean = clean.replace(/[يتن]\s*[\u4E00-\u9FFF]+\s*لك/g, "يقدملك");
          clean = clean.replace(/[\u4E00-\u9FFF]+/g, " ");
          clean = clean.replace(/δύο/gi, "2");
          clean = clean.replace(/[\u0370-\u03FF\u0400-\u052F\u2E80-\u33FF\uA000-\uD7AF\uF900-\uFAFF]+/g, "");
          clean = clean.replace(/[ \t]{2,}/g, " ");
        }
        // Hard ToS Guardrail: Never allow a Support Ticket draft mentioning buying/selling/trading accounts
        const ticketHeaderRe = /(#{2,3}\s*3\.[^\n]*(?:دعم|روبلوكس|Support|Ticket|رسالة)[^\n]*\n)([\s\S]*)$/i;
        const m = clean.match(ticketHeaderRe);
        if (m) {
          const ticketBody = m[2] || "";
          const violatesTos = /مهتم بشراء|شراء حساب|أشتري حساب|اشتري حساب|اشتريت الحساب|هشتري|بشتري|تأكيد إن الحساب|interested in buying|buy(ing)? (a |an |this )?(roblox )?account|bought (this |the )?account|purchased (this |the )?account|safe to buy|confirm.*safe/i.test(ticketBody);
          if (violatesTos) {
            const replacementSection = targetLang === "ar"
              ? "### 3. ⛔ تنبيه هام: ممنوع إرسال رسالة لدعم روبلوكس بخصوص شراء الحساب!\nسؤال دعم روبلوكس عن أمان حساب قبل الشراء أو ذكر إنك اشتريت الحساب يُخالف شروط روبلوكس ويؤدي لقفل الحساب نهائياً. تأكد فقط من استلام الإيميل الأول بالباسورد وأقدم الفواتير من البائع مباشرة."
              : "### 3. ⛔ Warning: Do NOT Message Roblox Support About Buying Accounts\nBuying, selling, or pre-purchase verification violates Roblox Terms of Service and causes permanent termination. Never send a ticket mentioning buying an account; verify the original creation email and earliest receipts with the seller instead.";
            clean = clean.replace(ticketHeaderRe, replacementSection);
          }
        }
        return clean;
      }

      if (env.ALBER_CACHE) {
        const cached = await env.ALBER_CACHE.get(kvKey);
        if (cached) {
          const sanitizedCached = sanitizeReplyText(cached, lang);
          return new Response(JSON.stringify({ reply: sanitizedCached, cached: true }), {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
      }

      const prompt = [
        `Language Rule: ${langDirective}`,
        `Target Account: @${targetUsername}`,
        userRole ? `Claimant Role: ${userRole}` : "",
        `Issue Category: ${issueType}`,
        intelPromptLine,
        contextSummary ? `Forensic & Device/Wi-Fi/MAC Context:\n${contextSummary}` : "",
        `User Question:\n${userMessage}`,
      ].filter(Boolean).join("\n\n");

      const configuredModel = String(env.GEMINI_MODEL || "").trim();
      const geminiModels = [
        ...new Set([
          "gemini-2.5-flash-lite",
          "gemini-2.5-flash",
          "gemini-2.0-flash",
          configuredModel,
        ].filter((m) => m && m !== "gemini-3.8-flash")),
      ];

      let reply = "";
      let primaryErrTxt = "";
      let hitRateLimit = false;

      if (env.GEMINI_API_KEY) {
        const payloadBody = JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.3, maxOutputTokens: 1050 },
        });

        for (const m of geminiModels) {
          try {
            const gRes = await fetch(
              `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${env.GEMINI_API_KEY}`,
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: payloadBody,
                signal: AbortSignal.timeout(6500),
              }
            );

            if (gRes.ok) {
              const gJson = await gRes.json();
              reply =
                gJson?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("").trim() || "";
              if (reply) break;
            } else {
              const errTxt = await gRes.text();
              if (!primaryErrTxt) {
                primaryErrTxt = `[${m} -> ${gRes.status}] ${errTxt}`;
              }
              if (gRes.status === 429) {
                hitRateLimit = true;
              }
              if ([429, 503, 404, 500, 502].includes(gRes.status)) {
                continue;
              }
            }
          } catch (err) {
            if (!primaryErrTxt) {
              primaryErrTxt = `[${m} -> timeout_or_error] ${String(err?.message || err)}`;
            }
            continue;
          }
        }
      }

      if (!reply && env.AI) {
        const cfModels = [
          "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
          "@cf/meta/llama-3.1-8b-instruct-fast",
        ];
        for (const cfModel of cfModels) {
          try {
            const aiRes = await env.AI.run(cfModel, {
              messages: [
                { role: "system", content: systemPrompt },
                { role: "user", content: prompt },
              ],
              max_tokens: 1100,
              temperature: 0.3,
            });
            const candidate = String(
              aiRes?.response || aiRes?.choices?.[0]?.message?.content || ""
            ).trim();
            if (candidate) {
              reply = candidate;
              break;
            }
          } catch (cfErr) {
            if (!primaryErrTxt) {
              primaryErrTxt = `[${cfModel}] ${String(cfErr?.message || cfErr)}`;
            }
          }
        }
      }

      if (!reply && env.FALLBACK_API_URL && env.FALLBACK_API_KEY) {
        try {
          const fbRes = await fetch(env.FALLBACK_API_URL, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${env.FALLBACK_API_KEY}`,
            },
            body: JSON.stringify({
              model: env.FALLBACK_MODEL || "openrouter/free",
              messages: [
                { role: "system", content: systemPrompt },
                { role: "user", content: prompt },
              ],
              temperature: 0.3,
              max_tokens: 1100,
            }),
          });

          if (fbRes.ok) {
            const fbJson = await fbRes.json();
            reply = String(fbJson?.choices?.[0]?.message?.content || "").trim();
          }
        } catch (_) {}
      }

      if (!reply) {
        const statusCode = hitRateLimit ? 429 : 502;
        const errMsg =
          lang === "en"
            ? "Temporary high server load, please wait a few seconds and try again."
            : lang === "tl"
              ? "Medyo busy ang server ngayon, maghintay ng ilang segundo at subukan ulit."
              : lang === "id"
                ? "Server sedang sibuk sesaat, tunggu beberapa detik lalu coba lagi."
                : hitRateLimit
                  ? "السيرفر عليه ضغط لحظي، استنى ثواني وجرب تاني."
                  : "معلش حصل ضغط لحظي، جرب تدوس إرسال تاني.";
        return new Response(
          JSON.stringify({
            error: errMsg,
            details: primaryErrTxt.slice(0, 400),
          }),
          {
            status: statusCode,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      reply = sanitizeReplyText(reply, lang);

      if (env.ALBER_CACHE) {
        ctx.waitUntil(env.ALBER_CACHE.put(kvKey, reply, { expirationTtl: 604800 }));

        // Record Anonymized Problem Telemetry for Admin Dashboard
        ctx.waitUntil((async () => {
          try {
            const msgLower = (userMessage + " " + issueType).toLowerCase();
            let problemType = "general_inquiry";
            if (/سحب|مسروق|سرق|pull|hack|stolen|revert|reclaimed/i.test(msgLower)) problemType = "account_pulled";
            else if (/باند|حظر|تبنيد|قفل|بند|ban|terminated|closed|lock|suspended/i.test(msgLower)) problemType = "ban_or_security_lock";
            else if (/شراء|اشتر|شريت|بشتري|فحص|buy|purchase|safe_to_buy/i.test(msgLower)) problemType = "pre_purchase_check";
            else if (/باسورد|كلمة السر|2fa|رمز|كود|password|authenticator|otp/i.test(msgLower)) problemType = "password_2fa_recovery";

            const rawSum = await env.ALBER_CACHE.get("telemetry:summary");
            let data = rawSum ? JSON.parse(rawSum) : { totalQueries: 0, issues: {}, langs: {}, recent: [] };
            data.totalQueries = (data.totalQueries || 0) + 1;
            data.issues[problemType] = (data.issues[problemType] || 0) + 1;
            data.langs[lang] = (data.langs[lang] || 0) + 1;
            if (!Array.isArray(data.recent)) data.recent = [];
            data.recent.unshift({
              ts: new Date().toISOString(),
              issue: problemType,
              lang: lang
            });
            if (data.recent.length > 50) data.recent = data.recent.slice(0, 50);
            await env.ALBER_CACHE.put("telemetry:summary", JSON.stringify(data), { expirationTtl: 2592000 });
          } catch (_) {}
        })());
      }

      return new Response(JSON.stringify({ reply, cached: false }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    } catch (e) {
      return new Response(JSON.stringify({ error: "Worker error", message: String(e?.message || e) }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
  },
};

function extractTargetUsername(body, contextSummary) {
  let cand = String(body?.username || "").trim();
  if (!cand && contextSummary) {
    const m = String(contextSummary).match(/\bUSER:@?([A-Za-z0-9_]{3,32})\b/);
    if (m) cand = m[1];
  }
  cand = cand.replace(/^@+/, "").trim();
  if (!/^[A-Za-z0-9_]{3,32}$/.test(cand)) return "";
  const lower = cand.toLowerCase();
  if (lower === "unknown" || lower === "username") return "";
  return cand;
}

function buildPublicIntel(rec) {
  return {
    username: rec.username || "",
    total_lookups: rec.total_lookups || 0,
    unique_reporters_count: Array.isArray(rec.unique_reporter_hashes) ? rec.unique_reporter_hashes.length : 0,
    pre_purchase_checks: rec.pre_purchase_checks || 0,
    unique_buyers_checked: Array.isArray(rec.unique_buyer_hashes) ? rec.unique_buyer_hashes.length : 0,
    reported_issues: rec.reported_issues || 0,
    stolen_or_pulled_reports: rec.stolen_or_pulled_reports || 0,
    data_verified_pullbacks: rec.data_verified_pullbacks || 0,
    data_counter_pulls: rec.data_counter_pulls || 0,
    data_mass_reverts: rec.data_mass_reverts || 0,
    has_archive_data: !!rec.has_archive_data,
    age_change_flagged: !!rec.age_change_flagged,
    gov_id_flagged: !!rec.gov_id_flagged,
    has_paid_receipts: !!rec.has_paid_receipts,
    first_seen_at: rec.first_seen_at || null,
    last_seen_at: rec.last_seen_at || null
  };
}

async function readAccountIntel(env, username) {
  const keyName = String(username || "").replace(/^@+/, "").toLowerCase();
  if (!keyName || !env.ALBER_CACHE) {
    return buildPublicIntel({ username });
  }
  try {
    const raw = await env.ALBER_CACHE.get(`acct_intel:${keyName}`);
    if (raw) {
      return buildPublicIntel(JSON.parse(raw));
    }
  } catch (_) {}
  return buildPublicIntel({ username });
}

async function updateAccountIntel(env, { username, role, objective, issueType, workspaceId, clientIp, archiveMetrics }) {
  const cleanUser = String(username || "").replace(/^@+/, "").trim();
  const keyName = cleanUser.toLowerCase();
  if (!keyName || !env.ALBER_CACHE) {
    return buildPublicIntel({ username: cleanUser });
  }

  const kvKey = `acct_intel:${keyName}`;
  const nowIso = new Date().toISOString();
  let rec = null;
  try {
    const raw = await env.ALBER_CACHE.get(kvKey);
    if (raw) rec = JSON.parse(raw);
  } catch (_) {}

  if (!rec || typeof rec !== "object") {
    rec = {
      username: cleanUser,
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
  }

  const reporterRaw = `${clientIp || "anon"}|${workspaceId || "nowsid"}`;
  const reporterHash = (await sha256Hex(reporterRaw)).slice(0, 12);

  if (!Array.isArray(rec.unique_reporter_hashes)) rec.unique_reporter_hashes = [];
  if (!Array.isArray(rec.unique_buyer_hashes)) rec.unique_buyer_hashes = [];

  if (!rec.unique_reporter_hashes.includes(reporterHash) && rec.unique_reporter_hashes.length < 300) {
    rec.unique_reporter_hashes.push(reporterHash);
  }

  const roleLower = String(role || "").toLowerCase();
  const issueLower = String(issueType || "").toLowerCase();
  const objNum = Number(objective || 0);

  const isPreBuy = roleLower === "buyer_pre" || roleLower.includes("prospective") || objNum === 2 || issueLower === "pre_buy_check";
  const isStolen = roleLower === "buyer_stolen" || roleLower.includes("stolen") || objNum === 5 || issueLower === "pulled_back";
  const isIssue = isStolen || objNum === 1 || objNum === 3 || objNum === 4 || ["hijacked", "lost_2fa", "banned", "billing_refund", "portal_codes"].includes(issueLower);

  rec.total_lookups = (rec.total_lookups || 0) + 1;
  rec.last_seen_at = nowIso;

  if (isPreBuy) {
    rec.pre_purchase_checks = (rec.pre_purchase_checks || 0) + 1;
    if (!rec.unique_buyer_hashes.includes(reporterHash) && rec.unique_buyer_hashes.length < 300) {
      rec.unique_buyer_hashes.push(reporterHash);
    }
  }
  if (isIssue) {
    rec.reported_issues = (rec.reported_issues || 0) + 1;
  }
  if (isStolen) {
    rec.stolen_or_pulled_reports = (rec.stolen_or_pulled_reports || 0) + 1;
  }

  if (archiveMetrics && typeof archiveMetrics === "object") {
    rec.has_archive_data = true;
    rec.data_verified_pullbacks = Math.max(rec.data_verified_pullbacks || 0, Number(archiveMetrics.actualPulls || 0));
    rec.data_counter_pulls = Math.max(rec.data_counter_pulls || 0, Number(archiveMetrics.counterPulls || 0));
    rec.data_mass_reverts = Math.max(rec.data_mass_reverts || 0, Number(archiveMetrics.massReverts || 0));
    if (archiveMetrics.hasAgeChange) rec.age_change_flagged = true;
    if (archiveMetrics.govIdActive) rec.gov_id_flagged = true;
    if (Number(archiveMetrics.paidCount || 0) > 0) rec.has_paid_receipts = true;
  }

  try {
    await env.ALBER_CACHE.put(kvKey, JSON.stringify(rec), { expirationTtl: 15552000 });
  } catch (_) {}

  return buildPublicIntel(rec);
}

async function sha256Hex(str) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function timingSafeEqualStr(a, b) {
  const sa = String(a || ""), sb = String(b || "");
  if (sa.length !== sb.length) return false;
  let diff = 0;
  for (let i = 0; i < sa.length; i++) diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
  return diff === 0;
}

async function verifyWorkerOperatorAuth(request, env) {
  const configuredSecret = env.RSI_ADMIN_KEY || env.ADMIN_KEY || "";
  const providedKey = request.headers.get("X-Admin-Token") || request.headers.get("X-Admin-Key") || "";
  if (providedKey) {
    if (!configuredSecret) {
      return { ok: false, status: 503, code: "ADMIN_UNCONFIGURED", error: "Operator authentication secret is not configured." };
    }
    if (timingSafeEqualStr(providedKey, configuredSecret)) {
      return { ok: true, actor: "operator_key" };
    }
    return { ok: false, status: 403, code: "FORBIDDEN_ADMIN", error: "Unauthorized" };
  }

  // Also check verified SUPER_ADMIN session bearer if RSI_SESSION_SECRET is configured
  const authHdr = request.headers.get("Authorization") || "";
  const bearer = authHdr.startsWith("Bearer ") ? authHdr.slice(7).trim() : "";
  if (bearer && env.RSI_SESSION_SECRET) {
    try {
      const parts = bearer.split(".");
      if (parts.length === 2) {
        const enc = new TextEncoder();
        const key = await crypto.subtle.importKey("raw", enc.encode(env.RSI_SESSION_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
        const expected = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(parts[0])))))
          .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
        if (timingSafeEqualStr(expected, parts[1])) {
          const pad = parts[0].replace(/-/g, "+").replace(/_/g, "/") + "===".slice((parts[0].length + 3) % 4);
          const claims = JSON.parse(atob(pad));
          if (claims && claims.user_id && (!claims.exp || Date.now() / 1000 <= claims.exp) && (claims.role === "SUPER_ADMIN" || claims.role === "OPERATOR")) {
            // A valid signature proves token integrity, not that the account is
            // still active. Re-check the current account state on every request.
            if (!env.RSI_DB) {
              return { ok: false, status: 503, code: "ADMIN_AUTH_UNAVAILABLE", error: "Operator account status cannot be verified." };
            }
            const adminUser = await env.RSI_DB.prepare(
              "SELECT account_status FROM rsi_users WHERE user_id = ?"
            ).bind(claims.user_id).first();
            if (adminUser && adminUser.account_status === "ACTIVE") {
              return { ok: true, actor: `session:${claims.user_id}` };
            }
            return { ok: false, status: 403, code: "FORBIDDEN_ADMIN", error: "Operator account is inactive or unavailable." };
          }
        }
      }
    } catch (_) {}
  }

  if (!configuredSecret) {
    return { ok: false, status: 503, code: "ADMIN_UNCONFIGURED", error: "Operator authentication secret is not configured." };
  }
  return { ok: false, status: 401, code: "UNAUTHORIZED", error: "Operator authentication required." };
}
