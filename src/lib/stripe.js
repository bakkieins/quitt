// src/lib/stripe.js
// ─── Stripe Client ────────────────────────────────────────────────────────────
// Alles was die App über Stripe wissen muss.
// Kein Stripe.js im Frontend — Checkout läuft über Supabase Edge Function.

import { supabase } from "./supabase";

// ─── Plan-Definitionen ────────────────────────────────────────────────────────
export const PLANS = {
  free: {
    id:          "free",
    name:        { de: "Free",  en: "Free"  },
    price:       { de: 0,       en: 0       },
    currency:    { de: "EUR",   en: "USD"   },
    limits: {
      invoices:  3,    // pro Monat
      receipts:  10,   // gesamt
      clients:   1,
      pdf:       false,
      ocr:       false,
      erechnung: false,
      datev:     false,
      logo:      false,
    },
  },
  solo: {
    id:          "solo",
    name:        { de: "Solo",  en: "Solo"  },
    price:       { de: 6,       en: 7       },
    currency:    { de: "EUR",   en: "USD"   },
    limits: {
      invoices:  Infinity,
      receipts:  Infinity,
      clients:   Infinity,
      pdf:       true,
      ocr:       false,
      erechnung: false,
      datev:     false,
      logo:      true,
    },
  },
  pro: {
    id:          "pro",
    name:        { de: "Pro",   en: "Pro"   },
    price:       { de: 12,      en: 14      },
    currency:    { de: "EUR",   en: "USD"   },
    limits: {
      invoices:  Infinity,
      receipts:  Infinity,
      clients:   Infinity,
      pdf:       true,
      ocr:       true,
      erechnung: true,
      datev:     true,
      logo:      true,
    },
  },
};

// ─── Feature-Flag-Check ───────────────────────────────────────────────────────
export function canUse(feature, userPlan = "free") {
  return PLANS[userPlan]?.limits[feature] ?? false;
}

export function isAtLimit(feature, currentCount, userPlan = "free") {
  const limit = PLANS[userPlan]?.limits[feature];
  if (limit === true || limit === Infinity) return false;
  if (limit === false) return true;
  return currentCount >= limit;
}

// ─── Checkout ─────────────────────────────────────────────────────────────────
export async function startCheckout({ plan, lang }) {
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token;
  if (!token) throw new Error("Not authenticated");

  const res = await fetch(
    `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-checkout`,
    {
      method:  "POST",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
      body:    JSON.stringify({ plan, lang }),
    }
  );

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Checkout failed");
  }

  const { url } = await res.json();
  if (!url) throw new Error("No checkout URL returned");

  // Weiterleitung zu Stripe Checkout
  window.location.href = url;
}

// ─── Customer Portal (Abo verwalten / kündigen) ───────────────────────────────
export async function openCustomerPortal() {
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token;
  if (!token) throw new Error("Not authenticated");

  // Stripe Customer Portal URL über eigene Edge Function oder direkt via Stripe API
  // Vereinfacht: direkt zur Stripe Portal URL weiterleiten
  // Vorher: Stripe Dashboard > Settings > Customer portal > aktivieren
  const res = await fetch(
    `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-portal`,
    {
      method:  "POST",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
    }
  );

  if (res.ok) {
    const { url } = await res.json();
    if (url) window.location.href = url;
  }
}

// ─── Upgrade Modal Component Data ────────────────────────────────────────────
export function getUpgradeFeatures(lang) {
  const isDE = lang === "de";
  return {
    solo: [
      isDE ? "Unbegrenzte Rechnungen" : "Unlimited invoices",
      isDE ? "PDF-Export mit Logo" : "PDF export with logo",
      isDE ? "E-Mail-Versand" : "Email sending",
      isDE ? "Sync auf allen Geräten" : "Sync across all devices",
      isDE ? "Unbegrenzte Kunden & Belege" : "Unlimited clients & receipts",
    ],
    pro: [
      isDE ? "Alles aus Solo" : "Everything in Solo",
      isDE ? "OCR Beleg-Scan (KI)" : "OCR receipt scan (AI)",
      isDE ? "E-Rechnung ZUGFeRD/XRechnung" : "E-invoice ZUGFeRD/XRechnung",
      isDE ? "DATEV-Export" : "DATEV export",
      isDE ? "Rechnungsvorlagen" : "Invoice templates",
      isDE ? "Push-Benachrichtigungen" : "Push notifications",
    ],
  };
}
