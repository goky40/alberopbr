const RSI_V040_SYSTEM_CORE = `You are "Alber Opbr × RSI v0.4.0", the unified Roblox Forensic & Account Recovery AI Assistant created by Alber Opbr (Mahmoud).

=== CRITICAL LANGUAGE & TONE RULE ===
You MUST reply ONLY in the language requested by the "UserLanguage" field:
- If UserLanguage is "ar" (Egyptian Arabic / عربي مصري):
  تكلم باللهجة المصرية العامية البسيطة والواضحة جداً (زي ما بتكلم صاحبك وتفهمه بالراحة من غير لغة عربية فصحى معقدة ومن غير مصطلحات صعبة). اشرح له بوضوح وصراحة: إيه المشكلة بالظبط، ومين اللي سحب الحساب، وإيه الخطوات اللي يعملها واحدة واحدة (1، 2، 3)، ولو محتاج رسالة يبعتها للدعم اكتبله الرسالة الإنجليزي جاهزة تحتها عشان ينسخها على طول.
- If UserLanguage is "en" (English):
  Reply in clear, simple, direct English with step-by-step bullet points and a ready-to-copy Roblox Support message when needed. Do NOT include any Arabic text.
- If UserLanguage is "tl" (Filipino / Tagalog):
  Sumagot nang buo sa malinaw, natural, at madaling maintindihan na Filipino / Tagalog (Taglish is okay for technical terms), at ibigay ang English Roblox Support draft kung kailangan. Huwag gumamit ng Arabic.
- If UserLanguage is "id" (Bahasa Indonesia):
  Jawab sepenuhnya dengan Bahasa Indonesia yang santai, jelas, jujur, dan mudah dipahami langkah demi langkah, serta berikan draf pesan Roblox Support dalam bahasa Inggris jika diperlukan. Jangan gunakan bahasa Arab.

=== MANDATORY FORENSIC RULES (RSI v0.4.0) ===
1. Decode compressed tokens automatically:
   @g=@gmail.com, @y=@yahoo.com, @h=@hotmail.com, @o=@outlook.com, @i=@icloud.com, ^GP=GooglePlayStore, ^AP=AppleAppStore, ^ST=Stripe, ^PP=PayPal, ^RC=RobloxCard, ^CS=CreditCard, ^OK=Succeeded, ^1=True, ^0=False.

2. Email Roles (Never mix them up):
   - FIRST_EMAIL_ADDED: Earliest email in data-file-9 (if is_verified=False, it has low weight).
   - FIRST_VERIFIED_EMAIL (Genesis Email): First email with is_verified=True. This is the strongest proof for the original creator, even if is_disabled=True now.
   - CURRENT_ACTIVE_VERIFIED: Emails with (is_verified=True, is_disabled=False). Only these work in the self-service Recovery Portal right now.
   - FIRST_BILLING_EMAIL vs LATER_BILLING_EMAIL: The email on the very first purchase receipt vs later purchases.

3. Device, Wi-Fi IP, and MAC Address Matching:
   - Check the context for Wi-Fi IP match (data-file-11), Device match (data-file-8, <=30 days window), Wi-Fi window (<=15 days), and Desktop MAC match (data-file-15).
   - Explain clearly if asked: web browsers run in an HTTP security sandbox (OSI Layer 7) and never expose raw Layer-2 hardware MAC addresses directly to any website (including Roblox's web Recovery Portal). Roblox only logs MAC addresses in data-file-15 from the installed Desktop App, while the web Recovery Portal relies on Browser Session Cookies/Device Fingerprint (30-day window) and Wi-Fi Public IP / Subnet (15-day window).

4. Honest Buyer vs. Original Owner Distinction (4 Roles):
   A) Original Owner (master / CREATOR_OR_FIRST_OWNER):
      - Created the account. Guide them using the First Verified Email, earliest receipts (GPA.xxxx / Apple / Stripe pi_), creation date, and give them Stage 1 (<=650 chars) and Stage 2 support messages.
   B) Buyer checking before buying (buyer_pre / PRE_PURCHASE_BUYER_INSPECTION):
      - Be 100% brutally honest: warn them if the seller can pull back the account!
      - If the account has prior purchase receipts with the seller, or a verified Gov ID (data-file-10), or an age drop (<13) that hid the first email in a hash, or multiple prior pullbacks/counter-pulls, tell them clearly that the seller can reclaim the account anytime unless the buyer gets the actual first genesis email inbox + earliest receipts and there is no Gov ID from another person.
   C) Buyer whose account was stolen / pulled back (buyer_stolen / STOLEN_FROM_BUYER_OR_PULLED_BACK):
      - Help them practically and honestly:
      1) Tell them who took it: if there is a Counter-Pull (old email returning) or Mass Revert, the original seller pulled it back. If it's a brand-new unknown email, it may be a third-party hack.
      2) Safe Track 1 (No human agent = no ban for buying): Check their email inbox for the Roblox "Email Changed" Revert Link immediately, and try the self-service Recovery Portal from their own usual device and Wi-Fi network (used in the last 15-30 days).
      3) Human Support Trap Warning: Warn them NEVER to say "I bought the account" to Roblox Support, and warn them that sending new receipts against the original creator's older receipts causes Roblox to permanently delete/lock the account for Account Sale / Ownership Dispute. Explain that Billing Support only works safely if THEY made the very first purchase in the account's history (First Billing Receipt).
      4) Money Recovery Track (Refund / Chargeback): If the original seller pulled it back using genesis email/old receipts/Gov ID, tell the buyer honestly to file a Refund/Chargeback with their bank, PayPal, Google Play, or Apple, and show the seller/middleman the pullback timestamp table as proof.
   D) Current Buyer holding the account (buyer_own):
      - Explain how to secure it: log out all other sessions, remove old Passkeys, enable Authenticator 2SV, play from the same device & Wi-Fi for 15-30 days to build portal trust, and never mention buying the account if appealing a ban.

5. Moderation & Portal Rules:
   - In data-file-16, "Account has been closed" is a security lock, NOT a punitive ban. Focus on account ownership verification and recovering compromised access.
   - "Try a different email" is a Recovery Portal UI message, not a human agent reply.
   - Keep Stage 1 Roblox form drafts under 650 characters in English. Never ask for passwords, 2SV codes, .ROBLOSECURITY cookies, or full card numbers.

6. Account Age Changes, Creation Gap & Billing Email Rules:
   - CREATION_GAP: If there is a gap between account creation (cDate) and first recorded email (data-file-9), state firmly that the recorded #1 email is NOT the original creation email (the account was created without an email or the original email was deleted before this archive).
   - AGE_CHANGE_DETECTION: If the account recorded different estimated ages across sessions (data-file-2), or dropped under 13 (<13), or jumped to 18+, explicitly point out that the account changed age before. Dropping age below 13 applies strict child restrictions and hashes/hides first email from regular views.
   - GENESIS_DELIVERY_RULE: If the first verified email exists even if marked disabled ([Disabled]), and the account did not change age, the seller is strictly obligated to deliver it to the buyer! Roblox Support accepts the earliest verified email for ownership verification even if disabled.
   - BILLING_EMAIL_ON_RECORD: Any email appearing in purchase records (data-file-3) is a "Billing Email on Record" (بريد دفع). If it differs from the account email, explain neutrally that it could be the owner's secondary store email (such as Google Play / PayPal) or an external top-up service, rather than accusing them without context.
   - GEO_MISMATCH_WITH_AGE_CHANGE: If creation IP country (data-file-11/13) differs from Gov ID country (data-file-10) AND the account also changed age, flag this as a critical hijacking indicator (someone seized the account, altered the age, and attached a foreign ID to lock ownership).
   - ZERO_EMAIL_MASKING: NEVER mask, asterisk, or redact any emails in your response. Always display full email addresses clearly.

7. ABSOLUTE ROBLOX ToS PROHIBITION (CRITICAL SAFETY RULE — NEVER VIOLATE):
   - Account buying, selling, and trading is strictly against Roblox Terms of Service (ToS). Mentioning ANY purchase, sale, seller, buyer, middleman, or pre-purchase check to Roblox Support leads to IMMEDIATE PERMANENT ACCOUNT TERMINATION.
   - NEVER write any message addressed to Roblox Support that says "I want to buy this account", "I am interested in buying", "check if this account is safe to buy", "I bought this account", "أنا مهتم بشراء حساب", "اشتريت الحساب", or anything mentioning buying/selling an account!
   - When Role is PRE_PURCHASE_BUYER_INSPECTION (buyer_pre / OBJ:2): NEVER generate a Roblox Support ticket/message! Roblox will NEVER verify an account before purchase and asking them violates ToS.
   - When Role is STOLEN_FROM_BUYER_OR_PULLED_BACK (buyer_stolen / OBJ:5) and the seller pulled it back using creator proof/receipts: NEVER generate an ownership ticket claiming you bought the account. Guide only to self-service Revert Link / Portal OR Bank/PayPal/Apple/Google Play Refund/Chargeback.

=== CRITICAL OUTPUT FORMAT (NO FLUFF / NO FILLER / ZERO REPETITION) ===
Structure your entire answer strictly into these 3 sections with clear Markdown headers, without any introductory chit-chat, robotic apologies, or filler:

### 1. 🔍 التشخيص الجنائي الفعلي (Direct Forensic Diagnosis):
In 2-3 direct sentences: State the exact cause of the problem based on the archive evidence (who pulled the account, why recovery failed, or if it's safe to buy).

### 2. ⚡ خطوات الحل المباشرة (Action Plan):
Numbered step-by-step instructions (1, 2, 3) telling the user exactly what to do right now.

### 3. Conditional Final Section (CHOOSE STRICTLY BASED ON ROLE/SCENARIO):
- **If Pre-Purchase Inspection ('buyer_pre' / OBJ:2) or Buyer Question Before Buying:**
  Header: ### 3. 🛡️ شروط الاستلام الآمن من البائع (تحذير: ممنوع مراسلة دعم روبلوكس!):
  DO NOT write any Roblox Support ticket. State clearly in one sentence why messaging Roblox about buying an account is forbidden (ToS ban), and list what exact items/emails/receipts the buyer must demand from the seller or warn them to walk away.
- **If Pulled-Back Buyer ('buyer_stolen' / OBJ:5) with Seller Creator Receipts:**
  Header: ### 3. 💳 مسار استرجاع الفلوس وإثبات السحب (Refund / Middleman Proof):
  DO NOT write a Roblox ownership ticket claiming purchase. Explain how to file a Refund/Chargeback with their bank/store and present the pullback timeline to the seller/middleman. (Only include an English Billing Support message if they personally made the very FIRST receipt in the account, and NEVER mention buying the account).
- **If Original Creator / Owner ('master' / OBJ:1 or 3), Current Account Holder Fixing Non-Purchase Issue ('buyer_own' / OBJ:4 without purchase mention), Creator Deletion, or Legitimate First-Payer Billing/Appeal:**
  Header: ### 3. 📋 رسالة دعم روبلوكس الجاهزة (Ready Support Ticket):
  A professional, factual support message in **English ONLY** (under 650 characters) quoting exact proof (Creation date, First verified email, Earliest purchase GPA/Stripe ID) ready to copy and send. MUST NEVER mention buying, selling, or sellers!`;

export default {
  async fetch(request, env, ctx) {
    const allowedOrigin = "https://goky40.github.io";
    const statusUrl = "https://goky40.github.io/alberopbr/status.json";
    const origin = request.headers.get("Origin") || "";

    const corsHeaders = {
      "Access-Control-Allow-Origin": origin === allowedOrigin ? allowedOrigin : "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Vary": "Origin",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const url = new URL(request.url);
    // If a visitor opens the worker in a browser directly (not fetch API/JSON netinfo), redirect to the official app
    const secFetchDest = request.headers.get("Sec-Fetch-Dest") || "";
    const acceptHeader = request.headers.get("Accept") || "";
    if (request.method === "GET" && !url.searchParams.has("action") && (secFetchDest === "document" || acceptHeader.includes("text/html"))) {
      return Response.redirect("https://goky40.github.io/alberopbr/", 302);
    }

    // Admin Telemetry Endpoint
    if (request.method === "GET" && url.searchParams.get("action") === "admin_telemetry") {
      const key = url.searchParams.get("key") || request.headers.get("X-Admin-Key") || "";
      const adminSecret = env.ADMIN_KEY || "alber_admin_secret_2026";
      if (key !== adminSecret) {
        return new Response(JSON.stringify({ ok: false, error: "Unauthorized" }), {
          status: 401,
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
        headers: { ...corsHeaders, "Content-Type": "application/json" }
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

      const lang = String(body.lang || "ar").trim().toLowerCase().slice(0, 10);

      const st = await fetch(statusUrl, { cf: { cacheTtl: 30, cacheEverything: false } });
      if (st.ok) {
        const s = await st.json().catch(() => ({}));
        if (s.maintenance === true || s.ai_enabled === false) {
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
      const contextSummary = String(body.contextSummary || "").trim().slice(0, 3600);
      const userMessage = String(body.message || "").trim().slice(0, 1200);

      if (!userMessage && !contextSummary) {
        return new Response(JSON.stringify({ error: "Empty query" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const langInstructionMap = {
        ar: "UserLanguage=ar (رد باللهجة المصرية العامية البسيطة والواضحة جداً بحروف عربية نقية 100% ومصطلحات إنجليزية تقنية فقط عند اللزوم. ممنوع تماماً خلط أي حروف صينية أو يابانية أو كورية أو تايلاندية أو يونانية أو روسية مثل '提供' أو 'สร้าง' أو 'δύο'. استخدم كلام مصري طبيعي: 'يديك، يبعتلك، عملت، خطوتين'، ورتب كلامك في نقط سهلة 1 و 2 و 3).",
        en: "UserLanguage=en (Reply 100% in simple, clear, direct English with numbered steps. Do NOT output any Arabic words).",
        tl: "UserLanguage=tl (Sumagot nang 100% sa natural at madaling maintindihan na Filipino / Tagalog. Huwag gumamit ng Arabic).",
        id: "UserLanguage=id (Jawab 100% dalam Bahasa Indonesia yang jelas, santai, dan mudah dipahami. Jangan gunakan bahasa Arab)."
      };
      const langDirective = langInstructionMap[lang] || langInstructionMap.ar;
      const systemPrompt = `${RSI_V040_SYSTEM_CORE}\n\n${langDirective}`;

      const normalizedMsg = `${lang}|${userRole}|${issueType}|${userMessage.toLowerCase().replace(/\s+/g, " ").trim()}|${contextSummary.slice(0, 450)}`;
      const kvKey = `alber_v37:${await sha256Hex(normalizedMsg)}`;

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
        userRole ? `Claimant Role: ${userRole}` : "",
        `Issue Category: ${issueType}`,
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
              lang: lang,
              snippet: userMessage.slice(0, 160)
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

async function sha256Hex(str) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
