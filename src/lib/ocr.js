// src/lib/ocr.js
// ─── OCR Client ───────────────────────────────────────────────────────────────
// Ruft die Supabase Edge Function auf — API Key bleibt auf dem Server.
// Rückgabe: { amount, date, category, note, merchant, currency } oder null bei Fehler.

import { supabase } from "./supabase";

// Kategorie-Mapping: Edge Function gibt englische oder deutsche Labels zurück,
// wir normalisieren auf die App-internen Werte.
const CATEGORY_MAP = {
  // Deutsch
  "Büromaterial":      "Büromaterial",
  "Reise":             "Reise",
  "Bewirtung":         "Bewirtung",
  "Software":          "Software",
  "Hardware":          "Hardware",
  "Telekommunikation": "Telekommunikation",
  "Sonstiges":         "Sonstiges",
  // Englisch → Deutsch
  "Office Supplies":   "Büromaterial",
  "Travel":            "Reise",
  "Meals":             "Bewirtung",
  "Other":             "Sonstiges",
  // Englisch → Englisch (für EN-Modus)
};

const EN_CATEGORY_MAP = {
  "Büromaterial":      "Office Supplies",
  "Reise":             "Travel",
  "Bewirtung":         "Meals",
  "Software":          "Software",
  "Hardware":          "Hardware",
  "Telekommunikation": "Telecom",
  "Sonstiges":         "Other",
  "Office Supplies":   "Office Supplies",
  "Travel":            "Travel",
  "Meals":             "Meals",
  "Other":             "Other",
};

/**
 * Scannt einen Beleg per OCR.
 *
 * @param {string} imageBase64 - data-URL oder reiner Base64-String
 * @param {string} mediaType   - "image/jpeg" | "image/png" | "image/webp"
 * @param {string} lang        - "de" | "en"
 * @param {string|null} receiptId - optional: Supabase receipt UUID um OCR-Text zu persistieren
 * @returns {Promise<{amount:number|null, date:string|null, category:string, note:string, merchant:string|null}|null>}
 */
export async function scanReceipt({ imageBase64, mediaType = "image/jpeg", lang = "de", receiptId = null }) {
  try {
    // Clerk JWT für Edge Function Auth holen
    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token;
    if (!token) throw new Error("Not authenticated");

    const res = await fetch(
      `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ocr-receipt`,
      {
        method: "POST",
        headers: {
          "Content-Type":  "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({ imageBase64, mediaType, receiptId }),
      }
    );

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      console.error("[ocr] Edge Function error:", err);
      return null;
    }

    const { ok, data } = await res.json();
    if (!ok || !data) return null;

    // Kategorie normalisieren
    const catMap = lang === "de" ? CATEGORY_MAP : EN_CATEGORY_MAP;
    const category = catMap[data.category] ?? (lang === "de" ? "Sonstiges" : "Other");

    return {
      amount:   typeof data.amount === "number" ? data.amount : null,
      date:     data.date     || null,
      category,
      note:     data.note     || "",
      merchant: data.merchant || null,
      currency: data.currency || (lang === "de" ? "EUR" : "USD"),
    };
  } catch (err) {
    console.error("[ocr] Error:", err);
    return null;
  }
}

/**
 * Konvertiert ein File-Objekt zu Base64 data-URL.
 */
export function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload  = e => resolve(e.target.result);
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.readAsDataURL(file);
  });
}

/**
 * Gibt den MIME-Type für eine Bilddatei zurück.
 * Supabase Edge Function + Anthropic akzeptieren: jpeg, png, gif, webp.
 */
export function getMediaType(file) {
  const map = {
    "image/jpeg": "image/jpeg",
    "image/jpg":  "image/jpeg",
    "image/png":  "image/png",
    "image/webp": "image/webp",
    "image/gif":  "image/gif",
  };
  return map[file.type] ?? "image/jpeg";
}
