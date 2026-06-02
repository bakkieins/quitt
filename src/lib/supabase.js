// src/lib/supabase.js
// ─── Supabase Client + alle Datenbankoperationen ──────────────────────────────
// Keys kommen aus .env — Platzhalter bis du sie einträgst.

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL      = import.meta.env.VITE_SUPABASE_URL      ?? 'https://PLACEHOLDER.supabase.co';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY ?? 'PLACEHOLDER_ANON_KEY';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ── Auth-Token für RLS setzen (wird von auth.js aufgerufen) ──────────────────
export function setSupabaseToken(token) {
  supabase.realtime.setAuth(token);
  // Clerk JWT wird als Authorization-Header mitgeschickt — Supabase liest sub daraus
}

// ── Generische Error-Behandlung ───────────────────────────────────────────────
function check(data, error, context) {
  if (error) {
    console.error(`[supabase] ${context}:`, error.message);
    return null;
  }
  return data;
}

// ─── PROFILE ─────────────────────────────────────────────────────────────────

export async function getProfile(userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();
  return check(data, error, 'getProfile');
}

export async function upsertProfile(userId, profile) {
  const { data, error } = await supabase
    .from('profiles')
    .upsert({ id: userId, ...profile }, { onConflict: 'id' })
    .select()
    .single();
  return check(data, error, 'upsertProfile');
}

export async function incrementInvoiceCount(userId) {
  const { data, error } = await supabase.rpc('increment_invoice_count', { uid: userId });
  return check(data, error, 'incrementInvoiceCount');
}

// ─── CLIENTS ─────────────────────────────────────────────────────────────────

export async function getClients(userId) {
  const { data, error } = await supabase
    .from('clients')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  return check(data, error, 'getClients') ?? [];
}

export async function insertClient(userId, client) {
  const { data, error } = await supabase
    .from('clients')
    .insert({ user_id: userId, ...client })
    .select()
    .single();
  return check(data, error, 'insertClient');
}

export async function deleteClient(clientId) {
  const { error } = await supabase.from('clients').delete().eq('id', clientId);
  if (error) console.error('[supabase] deleteClient:', error.message);
}

// ─── INVOICES ────────────────────────────────────────────────────────────────

export async function getInvoices(userId) {
  const { data, error } = await supabase
    .from('invoices')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  return check(data, error, 'getInvoices') ?? [];
}

export async function insertInvoice(userId, inv) {
  const row = invoiceToRow(userId, inv);
  const { data, error } = await supabase
    .from('invoices')
    .insert(row)
    .select()
    .single();
  return check(data, error, 'insertInvoice');
}

export async function updateInvoice(invoiceId, patch) {
  const { data, error } = await supabase
    .from('invoices')
    .update(patch)
    .eq('id', invoiceId)
    .select()
    .single();
  return check(data, error, 'updateInvoice');
}

export async function deleteInvoice(invoiceId) {
  const { error } = await supabase.from('invoices').delete().eq('id', invoiceId);
  if (error) console.error('[supabase] deleteInvoice:', error.message);
}

export async function setInvoicePaid(invoiceId, paid) {
  return updateInvoice(invoiceId, { paid });
}

// Konvertiert das App-Format → Supabase-Zeile
function invoiceToRow(userId, inv) {
  return {
    user_id:         userId,
    lang:            inv.lang,
    number:          inv.meta.number,
    invoice_date:    inv.meta.invoiceDate  || null,
    service_date:    inv.meta.serviceDate  || null,
    payment_terms:   inv.meta.paymentTerms || null,
    notes:           inv.meta.notes        || null,
    klein:           inv.klein ?? false,
    paid:            inv.paid  ?? false,
    net:             inv.totals?.net   ?? 0,
    vat:             inv.totals?.vat   ?? 0,
    gross:           inv.totals?.gross ?? 0,
    sender_name:     inv.sender?.name   ?? null,
    sender_street:   inv.sender?.street ?? null,
    sender_city:     inv.sender?.city   ?? null,
    sender_tax_id:   inv.sender?.taxId  ?? null,
    sender_email:    inv.sender?.email  ?? null,
    sender_iban:     inv.sender?.iban   ?? null,
    sender_bic:      inv.sender?.bic    ?? null,
    sender_bank:     inv.sender?.bank   ?? null,
    recipient_name:  inv.recipient?.name   ?? null,
    recipient_street:inv.recipient?.street ?? null,
    recipient_city:  inv.recipient?.city   ?? null,
    recipient_email: inv.recipient?.email  ?? null,
    recipient_phone: inv.recipient?.phone  ?? null,
    items:           inv.items ?? [],
  };
}

// Konvertiert Supabase-Zeile → App-Format
export function rowToInvoice(row) {
  return {
    id:        row.id,
    lang:      row.lang,
    paid:      row.paid,
    klein:     row.klein,
    createdAt: row.created_at,
    meta: {
      number:        row.number,
      invoiceDate:   row.invoice_date,
      serviceDate:   row.service_date,
      paymentTerms:  row.payment_terms,
      notes:         row.notes,
    },
    totals: { net: +row.net, vat: +row.vat, gross: +row.gross },
    sender: {
      name:   row.sender_name,
      street: row.sender_street,
      city:   row.sender_city,
      taxId:  row.sender_tax_id,
      email:  row.sender_email,
      iban:   row.sender_iban,
      bic:    row.sender_bic,
      bank:   row.sender_bank,
    },
    recipient: {
      name:   row.recipient_name,
      street: row.recipient_street,
      city:   row.recipient_city,
      email:  row.recipient_email,
      phone:  row.recipient_phone,
    },
    items: row.items ?? [],
  };
}

// ─── RECEIPTS ────────────────────────────────────────────────────────────────

export async function getReceipts(userId) {
  const { data, error } = await supabase
    .from('receipts')
    .select('*')
    .eq('user_id', userId)
    .order('date', { ascending: false });
  return check(data, error, 'getReceipts') ?? [];
}

export async function insertReceipt(userId, receipt) {
  const { data, error } = await supabase
    .from('receipts')
    .insert({
      user_id:  userId,
      date:     receipt.date     || null,
      amount:   receipt.amount   || 0,
      category: receipt.category || null,
      note:     receipt.note     || null,
      img_url:  receipt.imgUrl   || null,
    })
    .select()
    .single();
  return check(data, error, 'insertReceipt');
}

export async function updateReceiptOCR(receiptId, imgText) {
  return updateReceipt(receiptId, { img_text: imgText });
}

async function updateReceipt(receiptId, patch) {
  const { data, error } = await supabase
    .from('receipts')
    .update(patch)
    .eq('id', receiptId)
    .select()
    .single();
  return check(data, error, 'updateReceipt');
}

export async function deleteReceipt(receiptId) {
  const { error } = await supabase.from('receipts').delete().eq('id', receiptId);
  if (error) console.error('[supabase] deleteReceipt:', error.message);
}

// ─── MIGRATION: window.storage → Supabase ────────────────────────────────────
// Wird einmalig beim ersten Login aufgerufen wenn lokale Daten existieren.

const LEGACY_KEYS = {
  profile:  'inv_profile',
  clients:  'inv_clients',
  receipts: 'inv_receipts',
  history:  'inv_history',
  lang:     'inv_lang',
  count:    'inv_count',
};

async function legacyGet(key) {
  try {
    const r = await window.storage?.get(key);
    return r ? JSON.parse(r.value) : null;
  } catch { return null; }
}

export async function migrateLocalDataToSupabase(userId) {
  console.log('[migration] Starting local → Supabase migration for', userId);

  const [profile, clients, receipts, history, lang, count] = await Promise.all([
    legacyGet(LEGACY_KEYS.profile),
    legacyGet(LEGACY_KEYS.clients),
    legacyGet(LEGACY_KEYS.receipts),
    legacyGet(LEGACY_KEYS.history),
    legacyGet(LEGACY_KEYS.lang),
    legacyGet(LEGACY_KEYS.count),
  ]);

  const hasData = profile || (clients?.length) || (receipts?.length) || (history?.length);
  if (!hasData) {
    console.log('[migration] No local data found — skipping.');
    return false;
  }

  // Profile
  if (profile) {
    await upsertProfile(userId, {
      lang:          lang ?? 'de',
      invoice_count: count ?? 0,
      name:    profile.name,
      street:  profile.street,
      city:    profile.city,
      tax_id:  profile.taxId,
      email:   profile.email,
      phone:   profile.phone,
      iban:    profile.iban,
      bic:     profile.bic,
      bank:    profile.bank,
    });
  }

  // Clients
  if (clients?.length) {
    for (const c of clients) {
      await insertClient(userId, { name: c.name, email: c.email, phone: c.phone, street: c.street, city: c.city });
    }
  }

  // Invoices (history)
  if (history?.length) {
    for (const inv of history) {
      await insertInvoice(userId, inv);
    }
  }

  // Receipts
  if (receipts?.length) {
    for (const r of receipts) {
      await insertReceipt(userId, r);
    }
  }

  // Lokale Daten nach Migration löschen
  try {
    await Promise.all(Object.values(LEGACY_KEYS).map(k => window.storage?.delete(k)));
  } catch { /* ignore */ }

  console.log('[migration] Done — local data migrated to Supabase.');
  return true;
}
