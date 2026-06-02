// supabase/functions/create-checkout/index.ts
// ─── Stripe Checkout Session erstellen ───────────────────────────────────────
// Wird aufgerufen wenn Nutzer auf "Upgrade" klickt.
// Leitet zu Stripe Checkout weiter — kein eigenes Zahlungsformular nötig.
//
// Deployen:
//   supabase functions deploy create-checkout
//
// Secrets setzen:
//   supabase secrets set STRIPE_SECRET_KEY=sk_live_...
//   supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_...
//   supabase secrets set APP_URL=https://deine-domain.vercel.app

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import Stripe from "https://esm.sh/stripe@14";

const stripe        = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") ?? "", { apiVersion: "2024-06-20" });
const SUPABASE_URL  = Deno.env.get("SUPABASE_URL")       ?? "";
const SUPABASE_KEY  = Deno.env.get("SUPABASE_ANON_KEY")  ?? "";
const APP_URL       = Deno.env.get("APP_URL")             ?? "https://localhost:5173";

const CORS = {
  "Access-Control-Allow-Origin":  "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// ─── Stripe Price IDs (nach Anlage in Stripe Dashboard eintragen) ─────────────
// Stripe Dashboard > Products > Add Product
//   Solo DE: 6,00 EUR/Monat  → price_solo_de
//   Solo US: 7,00 USD/Monat  → price_solo_us
//   Pro  DE: 12,00 EUR/Monat → price_pro_de
//   Pro  US: 14,00 USD/Monat → price_pro_us
const PRICE_IDS: Record<string, string> = {
  solo_de: Deno.env.get("STRIPE_PRICE_SOLO_DE") ?? "price_PLACEHOLDER_SOLO_DE",
  solo_en: Deno.env.get("STRIPE_PRICE_SOLO_US") ?? "price_PLACEHOLDER_SOLO_US",
  pro_de:  Deno.env.get("STRIPE_PRICE_PRO_DE")  ?? "price_PLACEHOLDER_PRO_DE",
  pro_en:  Deno.env.get("STRIPE_PRICE_PRO_US")  ?? "price_PLACEHOLDER_PRO_US",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });

  try {
    // ── Auth check ──
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...CORS, "Content-Type": "application/json" } });
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...CORS, "Content-Type": "application/json" } });
    }

    // ── Parse request ──
    const { plan, lang } = await req.json(); // plan: "solo" | "pro", lang: "de" | "en"
    const priceKey = `${plan}_${lang === "de" ? "de" : "en"}`;
    const priceId  = PRICE_IDS[priceKey];

    if (!priceId || priceId.includes("PLACEHOLDER")) {
      return new Response(JSON.stringify({ error: "Price not configured. Add Stripe Price IDs as Supabase secrets." }), {
        status: 503, headers: { ...CORS, "Content-Type": "application/json" },
      });
    }

    // ── Get or create Stripe customer ──
    const { data: profile } = await supabase
      .from("profiles")
      .select("stripe_customer_id, email, name")
      .eq("id", user.id)
      .single();

    let customerId = profile?.stripe_customer_id;

    if (!customerId) {
      const customer = await stripe.customers.create({
        email:    profile?.email || user.email || "",
        name:     profile?.name  || "",
        metadata: { supabase_user_id: user.id },
      });
      customerId = customer.id;

      // Persist customer ID
      await supabase.from("profiles").update({ stripe_customer_id: customerId }).eq("id", user.id);
    }

    // ── Create Checkout Session ──
    const session = await stripe.checkout.sessions.create({
      customer:             customerId,
      mode:                 "subscription",
      payment_method_types: ["card"],
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${APP_URL}?upgrade=success&plan=${plan}`,
      cancel_url:  `${APP_URL}?upgrade=cancelled`,
      metadata:    { supabase_user_id: user.id, plan, lang },
      subscription_data: {
        metadata: { supabase_user_id: user.id, plan },
      },
      // Automatische Steuer (Stripe Tax) — optional aktivieren
      // automatic_tax: { enabled: true },
      allow_promotion_codes: true,
      billing_address_collection: "auto",
      locale: lang === "de" ? "de" : "en",
    });

    return new Response(JSON.stringify({ url: session.url }), {
      status: 200, headers: { ...CORS, "Content-Type": "application/json" },
    });

  } catch (err) {
    console.error("create-checkout error:", err);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500, headers: { ...CORS, "Content-Type": "application/json" },
    });
  }
});
