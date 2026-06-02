// supabase/functions/stripe-webhook/index.ts
// ─── Stripe Webhook Handler ───────────────────────────────────────────────────
// Empfängt Events von Stripe und aktualisiert profiles.plan in Supabase.
//
// Deployen:
//   supabase functions deploy stripe-webhook --no-verify-jwt
//   (kein JWT — Stripe signiert seinen eigenen Webhook)
//
// In Stripe Dashboard konfigurieren:
//   Developers > Webhooks > Add endpoint
//   URL: https://DEIN_PROJEKT.supabase.co/functions/v1/stripe-webhook
//   Events: checkout.session.completed, customer.subscription.updated,
//            customer.subscription.deleted, invoice.payment_failed

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import Stripe from "https://esm.sh/stripe@14";

const stripe           = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") ?? "", { apiVersion: "2024-06-20" });
const WEBHOOK_SECRET   = Deno.env.get("STRIPE_WEBHOOK_SECRET") ?? "";
const SUPABASE_URL     = Deno.env.get("SUPABASE_URL")          ?? "";
const SUPABASE_SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""; // Service role bypasses RLS

// ─── Plan aus Stripe Subscription ableiten ───────────────────────────────────
function planFromSubscription(subscription: Stripe.Subscription): "free" | "solo" | "pro" {
  const priceId = subscription.items.data[0]?.price?.id ?? "";
  const meta    = subscription.metadata?.plan ?? "";

  if (meta === "pro"  || priceId.includes("pro"))  return "pro";
  if (meta === "solo" || priceId.includes("solo")) return "solo";
  return "free";
}

serve(async (req) => {
  // Stripe webhooks sind POST requests mit raw body
  const body      = await req.text();
  const signature = req.headers.get("stripe-signature") ?? "";

  // ── Signatur verifizieren ──
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, WEBHOOK_SECRET);
  } catch (err) {
    console.error("Webhook signature verification failed:", err);
    return new Response("Invalid signature", { status: 400 });
  }

  // Service role client — bypasses RLS da wir von außen schreiben
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE);

  try {
    switch (event.type) {

      // ── Zahlung erfolgreich (Checkout abgeschlossen) ──────────────────────
      case "checkout.session.completed": {
        const session  = event.data.object as Stripe.CheckoutSession;
        const userId   = session.metadata?.supabase_user_id;
        const plan     = session.metadata?.plan as "solo" | "pro";
        const custId   = session.customer as string;

        if (!userId || !plan) break;

        await supabase.from("profiles").update({
          plan,
          stripe_customer_id:    custId,
          stripe_subscription_id: session.subscription as string,
          plan_updated_at:       new Date().toISOString(),
        }).eq("id", userId);

        console.log(`[webhook] ${userId} upgraded to ${plan}`);
        break;
      }

      // ── Abo geändert (Upgrade/Downgrade) ─────────────────────────────────
      case "customer.subscription.updated": {
        const sub    = event.data.object as Stripe.Subscription;
        const userId = sub.metadata?.supabase_user_id;
        if (!userId) break;

        const plan = sub.status === "active" ? planFromSubscription(sub) : "free";
        await supabase.from("profiles").update({
          plan,
          plan_updated_at: new Date().toISOString(),
        }).eq("id", userId);

        console.log(`[webhook] ${userId} plan → ${plan} (${sub.status})`);
        break;
      }

      // ── Abo gekündigt / abgelaufen ────────────────────────────────────────
      case "customer.subscription.deleted": {
        const sub    = event.data.object as Stripe.Subscription;
        const userId = sub.metadata?.supabase_user_id;
        if (!userId) break;

        await supabase.from("profiles").update({
          plan:            "free",
          plan_updated_at: new Date().toISOString(),
        }).eq("id", userId);

        console.log(`[webhook] ${userId} downgraded to free`);
        break;
      }

      // ── Zahlung fehlgeschlagen ────────────────────────────────────────────
      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        const custId  = invoice.customer as string;

        // Nutzer per E-Mail informieren (Stripe macht das automatisch wenn aktiviert)
        // Optional: Plan auf "grace period" setzen statt sofort auf free
        const { data: profile } = await supabase
          .from("profiles")
          .select("id")
          .eq("stripe_customer_id", custId)
          .single();

        if (profile) {
          console.log(`[webhook] Payment failed for user ${profile.id}`);
          // Hier optional: E-Mail via Resend senden
        }
        break;
      }

      default:
        console.log(`[webhook] Unhandled event: ${event.type}`);
    }

    return new Response(JSON.stringify({ received: true }), {
      status: 200, headers: { "Content-Type": "application/json" },
    });

  } catch (err) {
    console.error("[webhook] Handler error:", err);
    return new Response("Handler error", { status: 500 });
  }
});
