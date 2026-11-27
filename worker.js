let cachedSkillPrompt = null;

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
      const issueType = String(body.issueType || "general").trim().slice(0, 60);
      const contextSummary = String(body.contextSummary || "").trim().slice(0, 600);
      const userMessage = String(body.message || "").trim().slice(0, 600);

      if (!userMessage && !contextSummary) {
        return new Response(JSON.stringify({ error: "Empty query" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      if (!cachedSkillPrompt) {
        const fromEnv = String(env.SKILL_PROMPT || "").trim();
        const fromKv = env.ALBER_CACHE
          ? String((await env.ALBER_CACHE.get("alber_skill_prompt")) || "").trim()
          : "";
        cachedSkillPrompt =
          fromEnv ||
          fromKv ||
          "أنت المساعد الجنائي الذكي لبوابة Alber Opbr المتخصص في تحليل أرشيف حسابات Roblox (access-results.zip) ومساعدة المستخدمين في استرجاع حساباتهم وصياغة رسائل الدعم الرسمي بدقة واحترافية باللغة العربية، مع الحفاظ التام على الخصوصية وعدم طلب كلمات مرور أو رموز سرية.";
      }

      // مفتاح كاش مرن يقلل استهلاك الحصة في الأسئلة المتشابهة
      const normalizedMsg = `${issueType}|${userMessage.toLowerCase().replace(/\s+/g, " ").trim()}`;
      const kvKey = `alber_q:${await sha256Hex(normalizedMsg)}`;

      if (env.ALBER_CACHE) {
        const cached = await env.ALBER_CACHE.get(kvKey);
        if (cached) {
          return new Response(JSON.stringify({ reply: cached, cached: true }), {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
      }

      const compactSystemPrompt = cachedSkillPrompt.slice(0, 3500);
      const prompt = [
        `Issue: ${issueType}`,
        contextSummary ? `Context:\n${contextSummary}` : "",
        `Message:\n${userMessage}`,
      ].filter(Boolean).join("\n\n");

      const configuredModel = String(env.GEMINI_MODEL || "").trim();
      const geminiModels = [
        ...new Set([
          "gemini-2.5-flash",
          "gemini-2.5-flash-lite",
          "gemini-2.0-flash",
          "gemini-2.0-flash-lite",
          configuredModel,
          "gemini-3.8-flash",
        ].filter(Boolean)),
      ];

      let reply = "";
      let primaryErrTxt = "";
      let hitRateLimit = false;

      if (env.GEMINI_API_KEY) {
        const payloadBody = JSON.stringify({
          systemInstruction: { parts: [{ text: compactSystemPrompt }] },
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.25, maxOutputTokens: 900 },
        });

        for (const m of geminiModels) {
          try {
            const gRes = await fetch(
              `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${env.GEMINI_API_KEY}`,
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: payloadBody,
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
              // Continue trying next free model on 429, 503, 404, 500, 502
              if ([429, 503, 404, 500, 502].includes(gRes.status)) {
                continue;
              }
            }
          } catch (err) {
            if (!primaryErrTxt) {
              primaryErrTxt = `[${m} -> fetch_error] ${String(err?.message || err)}`;
            }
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
                { role: "system", content: compactSystemPrompt },
                { role: "user", content: prompt },
              ],
              max_tokens: 900,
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

      // مزود احتياطي إضافي متوافق مع OpenAI Chat Completions (إذا كان مضافاً في الإعدادات)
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
                { role: "system", content: compactSystemPrompt },
                { role: "user", content: prompt },
              ],
              temperature: 0.25,
              max_tokens: 900,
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
              ? "الحد المجاني الحالي على Gemini API ممتلئ مؤقتاً (Rate limit). انتظر قليلاً أو أضف مزوداً احتياطياً مجانياً."
              : "Gemini API error",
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
