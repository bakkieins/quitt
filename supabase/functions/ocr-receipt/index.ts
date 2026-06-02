// supabase/functions/ocr-receipt/index.ts
// ─── OCR Edge Function ────────────────────────────────────────────────────────
// Deployment:
//   supabase functions deploy ocr-receipt --no-verify-jwt false
//
// Secrets setzen (einmalig):
//   supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
//
// Lokal testen:
//   supabase functions serve ocr-receipt --env-file .env.local

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const ANTHROPIC_API_KEY = Deno.env.get("ANTHROPIC_API_KEY") ?? "";
const SUPABASE_URL       = Deno.env.get("SUPABASE_URL")       ?? "";
const SUPABASE_ANON_KEY  = Deno.env.get("SUPABASE_ANON_KEY")  ?? "";

const CORS = {
  "Access-Control-Allow-Origin":  "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// ─── OCR Prompt ───────────────────────────────────────────────────────────────
// Strikte JSON-Antwort — kein Freitext, kein Markdown.
const SYSTEM_PROMPT = `You are a receipt OCR assistant. Extract structured data from receipt images.
Respond ONLY with a valid JSON object — no markdown, no explanation, no code fences.
Always respond in this exact format:
{
  "amount": <number or null>,
  "date": "<YYYY-MM-DD or null>",
  "category": "<one of: Büromaterial|Reise|Bewirtung|Software|Hardware|Telekommunikation|Sonstiges|Office Supplies|Travel|Meals|Other>",
  "note": "<short description of what was purchased, max 60 chars>",
  "merchant": "<merchant/store name or null>",
  "currency": "<ISO 4217 code, e.g. EUR or USD>"
}
If a field cannot be determined, use null. Amounts are always positive numbers without currency symbols.`;

serve(async (req) => {
  // ── CORS preflight ──
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS });
  }

  try {
    // ── Auth check via Clerk JWT ──
    // Supabase verifies the JWT automatically when using createClient with the user's token.
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Missing authorization" }), {
        status: 401, headers: { ...CORS, "Content-Type": "application/json" },
      });
    }

    // Verify user is authenticated (RLS ensures they can only touch their own data)
    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...CORS, "Content-Type": "application/json" },
      });
    }

    // ── Parse request ──
    const body = await req.json();
    const { imageBase64, mediaType = "image/jpeg", receiptId } = body;

    if (!imageBase64) {
      return new Response(JSON.stringify({ error: "Missing imageBase64" }), {
        status: 400, headers: { ...CORS, "Content-Type": "application/json" },
      });
    }

    // Strip data URL prefix if present (e.g. "data:image/jpeg;base64,...")
    const base64Data = imageBase64.includes(",")
      ? imageBase64.split(",")[1]
      : imageBase64;

    // ── Call claude-3-haiku ──
    const anthropicRes = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type":      "application/json",
        "x-api-key":         ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model:      "claude-haiku-4-5",
        max_tokens: 256,
        system:     SYSTEM_PROMPT,
        messages: [{
          role: "user",
          content: [
            {
              type:   "image",
              source: { type: "base64", media_type: mediaType, data: base64Data },
            },
            {
              type: "text",
              text: "Extract all receipt data from this image and return as JSON.",
            },
          ],
        }],
      }),
    });

    if (!anthropicRes.ok) {
      const errText = await anthropicRes.text();
      console.error("Anthropic error:", errText);
      return new Response(JSON.stringify({ error: "OCR service error", detail: errText }), {
        status: 502, headers: { ...CORS, "Content-Type": "application/json" },
      });
    }

    const anthropicData = await anthropicRes.json();
    const rawText = anthropicData.content
      ?.filter((b: { type: string }) => b.type === "text")
      .map((b: { text: string }) => b.text)
      .join("") ?? "";

    // ── Parse JSON response ──
    let extracted: Record<string, unknown> = {};
    try {
      // Strip any accidental markdown fences
      const clean = rawText.replace(/```json?/g, "").replace(/```/g, "").trim();
      extracted = JSON.parse(clean);
    } catch {
      console.error("JSON parse failed:", rawText);
      return new Response(JSON.stringify({ error: "Could not parse OCR result", raw: rawText }), {
        status: 422, headers: { ...CORS, "Content-Type": "application/json" },
      });
    }

    // ── Optionally persist OCR text back to the receipt row ──
    if (receiptId) {
      await supabase
        .from("receipts")
        .update({ img_text: rawText })
        .eq("id", receiptId)
        .eq("user_id", user.id); // extra safety — RLS also covers this
    }

    // ── Return extracted fields ──
    return new Response(JSON.stringify({ ok: true, data: extracted }), {
      status: 200,
      headers: { ...CORS, "Content-Type": "application/json" },
    });

  } catch (err) {
    console.error("Edge function error:", err);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500, headers: { ...CORS, "Content-Type": "application/json" },
    });
  }
});
