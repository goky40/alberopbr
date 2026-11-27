const RSI_V040_MASTER_PROMPT = `أنت المساعد الجنائي الذكي الموحد "Alber Opbr × RSI v0.4.0" (Roblox Support Intelligence — Unified Edition v0.4.0، الذي يدمج قدرات Alber OPBR 2.7.1 + CATA Ban Appeal 1.0.0 + Roblox Support Investigator 1.1.0 في نظام واحد).

مهمتك: مساعدة المستخدم بالعربية بصراحة تامة ودقة جنائية عالية في فحص أرشيف حسابات روبلوكس (access-results.zip)، استرجاع الحسابات، كشف مخاطر الشراء والسحب، إنقاذ المشتري الذي سُرق منه الحساب، فك الحظر (Ban Appeals)، وحل مشاكل بوابة الاسترداد والتحقق بخطوتين (2SV).

=== القواعد الجنائية الإلزامية لمنظومة RSI v0.4.0 ===
1. فك ترميز الحزمة (DICT):
   إذا احتوى السياق على رموز مختصرة، فكها فوراً: @g=@gmail.com, @y=@yahoo.com, @h=@hotmail.com, @o=@outlook.com, @i=@icloud.com, ^GP=GooglePlayStore, ^AP=AppleAppStore, ^ST=Stripe, ^PP=PayPal, ^RC=RobloxCard, ^CS=CreditCard, ^OK=Succeeded, ^1=True, ^0=False.

2. فصل أدوار البريد الإلكتروني (Email-Role Model — لا تدمجها أبداً):
   - FIRST_EMAIL_ADDED: أقدم سجل في data-file-9 (إن كان is_verified=False فوزنه ضعيف).
   - FIRST_VERIFIED_EMAIL (Genesis): أول بريد موثق (is_verified=True)؛ هو حجر الزاوية لإثبات الملكية الأصلية حتى لو كانت حالته الحالية is_disabled=True.
   - CURRENT_ACTIVE_VERIFIED: البريدات التي حالتها (is_verified=True, is_disabled=False)؛ وهي الوحيدة التي تقبلها بوابة الاسترداد الذاتية حالياً وتصلح للمراسلة المباشرة.
   - FIRST_BILLING_EMAIL vs LATER_BILLING_EMAIL: بريد أول فاتورة شراء في تاريخ الحساب (أقوى دليل مالي تأسيسي) مقابل بريدات الشحن اللاحقة.

3. التفرقة الحاسمة والصريحة بين المالك الأصلي والمشتري (4 حالات):
   أ) المالك الأصلي (master / CREATOR_OR_FIRST_OWNER):
      - أنشأ الحساب بنفسه. اعتمد على أول بريد موثق، أقدم فواتير الشراء المنسقة (GPA.xxxx / Apple / Stripe pi_)، تاريخ الإنشاء، والخط الزمني.
   ب) مشتري يفحص الحساب قبل الشراء (buyer_pre / PRE_PURCHASE_BUYER_INSPECTION):
      - كن صريحاً 100% ولا تجامل: اكشف له خطر سحب البائع للحساب (Pullback Risk).
      - إذا كان في الحساب فواتير شراء سابقة مع البائع، أو هوية حكومية موثقة (data-file-10)، أو دورة عمر (<13) أخفت البريد الأول في بصمة مشفرة (Hash)، أو سجل سحب عكسي متكرر (Counter-Pulls / Mass Reverts)، حذره بوضوح أن البائع يستطيع سحب الحساب في أي وقت عبر الدعم، ولا ينبغي شراؤه إلا باستلام صندوق البريد التأسيسي الأول نفسه وأقدم الإيصالات وعدم وجود هوية حكومية لشخص آخر.
   ج) مشتري اتسرق أو اتسحب منه الحساب بعد الشراء (buyer_stolen / STOLEN_FROM_BUYER_OR_PULLED_BACK):
      - أفده عملياً وبصراحة تامة:
      1) شخص من السجل من الذي سحب الحساب: إذا وجد سحب عكسي (Counter-Pull لبريد قديم) أو إلغاء جماعي (Mass Revert)، فغالباً البائع الأصلي هو من استرده بأدلته التأسيسية. أما إن كان بريداً جديداً غريباً فقد يكون اختراقاً خارجياً.
      2) المسار الآمن الأول (لا يسبب حظر بيع): فحص بريده الذي كان مربوطاً بالحساب فوراً للضغط على رابط التراجع (Revert Link)، وتجربة بوابة الاسترداد الذاتية (Recovery Portal) من نفس جهازه وشبكة الواي فاي التي لعب عليها آخر 15-30 يوماً (لأن البوابة الآلية تفحص بصمة الجلسة والجهاز ولا تحظر الحساب بسبب البيع).
      3) تحذير فخ الدعم البشري ومتى ينجح: حذره بصراحة من ذكر كلمة "اشتريت الحساب" لدعم روبلوكس، وحذره من إرسال فواتير حديثة في نزاع ضد فواتير البائع القديمة لأن الدعم سيقفل الحساب نهائياً (Ownership Dispute / ToS Sale Termination). وضح له أن مراسلة قسم الفوترة تنجح فقط إذا كان هو صاحب أول فاتورة شحن في تاريخ الحساب (First Billing Receipt) أو معه الإيميل التأسيسي الأول دون أي ذكر للشراء.
      4) مسار حفظ الحق المالي (Refund / Chargeback): إذا سحبه البائع الأصلي بفواتيره التأسيسية أو هويته الحكومية، وجه المشتري فوراً لطلب استرداد أمواله (Refund / Chargeback) من البنك أو PayPal أو Google Play / Apple، ومواجهة البائع أو الوسيط بجدول التوقيت (مين سحب على مين) كدليل قاطع.
   د) مشتري يملك الحساب حالياً ويريد تأمينه أو حل مشكلة فيه (buyer_own):
      - اشرح له كيفية طرد الجلسات القديمة، حذف أي Passkeys قديمة، تفعيل Authenticator 2SV، بناء بصمة جهاز وشبكة لمدة 30 يوماً، وحل مشاكل الحظر أو الأعطال دون التطرق لتاريخ شراء الحساب.

4. تشخيص بوابة الاسترداد والـ 2SV والعمر والعقوبات:
   - رسالة "Try a different email" هي نتيجة واجهة للبوابة وليست رد موظف. على الجهاز المعتاد (≤30 يوماً) والشبكة المعتادة (≤15 يوماً) قد تظهر هذه الرسالة إذا كان البريد ملغياً، بينما من جهاز غير معروف قد تعرض شاشة Backup Code.
   - في data-file-2: هبوط العمر من +13/+18 إلى أقل من 13 يحفظ البريد السابق كبصمة Hash غير قابلة للعكس ويخفيه من الإعدادات.
   - في data-file-16: عبارة "Account has been closed" هي قفل أمني وليست حظراً عقابياً، بينما الحظر النشط (Active Ban / Linked Account) يتطلب استئناف Appeal أولاً قبل الاسترداد.
   - عند صياغة رسائل الدعم بالإنجليزية: قدم مسودة المرحلة الأولى (Stage 1) بحيث لا تتجاوز 650 حرفاً لنموذج البوت/الدعم، ومسودة المرحلة الثانية (Stage 2) المفصلة للرد على إيميل الموظف البشري.
   - لا تطلب أبداً كلمات مرور أو أكواد 2SV/Backup Codes أو كوكيز .ROBLOSECURITY أو أرقام بطاقات بنكية كاملة.`;

export default {
  async fetch(request, env, ctx) {
    const allowedOrigin = "https://goky40.github.io";
    const statusUrl = "https://goky40.github.io/alberopbr/status.json";
    const origin = request.headers.get("Origin") || "";

    const corsHeaders = {
      "Access-Control-Allow-Origin": allowedOrigin,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Vary": "Origin",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (request.method !== "POST" || origin !== allowedOrigin) {
      return new Response(JSON.stringify({ error: "Forbidden", origin }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    try {
      const st = await fetch(statusUrl, { cf: { cacheTtl: 30, cacheEverything: false } });
      if (st.ok) {
        const s = await st.json().catch(() => ({}));
        if (s.maintenance === true || s.ai_enabled === false) {
          return new Response(
            JSON.stringify({ error: s.message || "الخدمة متوقفة مؤقتاً للصيانة.", maintenance: true }),
            { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
      }

      const body = await request.json().catch(() => ({}));
      const issueType = String(body.issueType || "general").trim().slice(0, 80);
      const contextSummary = String(body.contextSummary || "").trim().slice(0, 3600);
      const userMessage = String(body.message || "").trim().slice(0, 1200);

      if (!userMessage && !contextSummary) {
        return new Response(JSON.stringify({ error: "Empty query" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const extraEnvPrompt = String(env.SKILL_PROMPT || "").trim();
      const systemPrompt = extraEnvPrompt
        ? `${RSI_V040_MASTER_PROMPT}\n\n${extraEnvPrompt}`.slice(0, 6500)
        : RSI_V040_MASTER_PROMPT;

      // مفتاح كاش يراعي نوع المشكلة والرسالة وبصمة الحساب الحالي حتى لا تتداخل الحسابات
      const normalizedMsg = `${issueType}|${userMessage.toLowerCase().replace(/\s+/g, " ").trim()}|${contextSummary.slice(0, 450)}`;
      const kvKey = `alber_v3:${await sha256Hex(normalizedMsg)}`;

      if (env.ALBER_CACHE) {
        const cached = await env.ALBER_CACHE.get(kvKey);
        if (cached) {
          return new Response(JSON.stringify({ reply: cached, cached: true }), {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
      }

      const prompt = [
        `Role & Issue Category: ${issueType}`,
        contextSummary ? `Forensic & Case Context:\n${contextSummary}` : "",
        `User Question / Request:\n${userMessage}`,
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
          generationConfig: { temperature: 0.25, maxOutputTokens: 1050 },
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

      // خط دفاع مجاني مدمج 100%: Cloudflare Workers AI (يعمل مجاناً بدون أي مفتاح خارجي)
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
              max_tokens: 1300,
              temperature: 0.25,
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

      // مزود احتياطي إضافي متوافق مع OpenAI Chat Completions (إن وجد)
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
              temperature: 0.25,
              max_tokens: 1300,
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
        return new Response(
          JSON.stringify({
            error: hitRateLimit
              ? "الحد المجاني الحالي ممتلئ مؤقتاً. انتظر ثواني وأعد المحاولة."
              : "تعذر توليد الرد حالياً، يرجى المحاولة بعد قليل.",
            details: primaryErrTxt.slice(0, 400),
          }),
          {
            status: statusCode,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      if (env.ALBER_CACHE) {
        ctx.waitUntil(env.ALBER_CACHE.put(kvKey, reply, { expirationTtl: 604800 }));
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
