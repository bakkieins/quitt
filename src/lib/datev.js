// src/lib/datev.js
// ─── DATEV-Export + ZIP-Belege (Sprint 7) ────────────────────────────────────
// Erzeugt:
//   1. DATEV CSV (Buchungsstapel-Format EXTF) — für Steuerberater
//   2. ZIP-Archiv mit Belegen + Übersicht CSV
//
// Verwendung:
//   import { generateDATEVExport, generateBelegZIP } from './datev';
//
//   // DATEV CSV:
//   generateDATEVExport(invoices, { beraterNr: "12345", mandantenNr: "67890", year: 2026 });
//
//   // Beleg-ZIP:
//   generateBelegZIP(receipts, { year: 2026, lang: "de" });
//
// Hinweis: Für DATEV wird Input I-09 benötigt (Steuerberater-Format).
// Diese Implementierung folgt DATEV EXTF v700 (2024).

// ─── Helpers ─────────────────────────────────────────────────────────────────

const fmtDateDE = dateStr => {
  if (!dateStr) return "";
  const [y, m, d] = dateStr.split("-");
  return `${d}.${m}.${y}`;
};

const amt = n => (parseFloat(n) || 0).toFixed(2).replace(".", ",");

const esc = s => {
  const str = String(s || "");
  if (str.includes(";") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

// ─── DATEV EXTF Header ───────────────────────────────────────────────────────
// Quelle: DATEV Schnittstellenbeschreibung EXTF Buchungsdatei v700
function buildDATEVHeader({ beraterNr = "", mandantenNr = "", year = new Date().getFullYear(), fromDate, toDate }) {
  const now = new Date();
  const created = `${now.getFullYear()}${String(now.getMonth()+1).padStart(2,"0")}${String(now.getDate()).padStart(2,"0")}`;
  const from = fromDate || `${year}0101`;
  const to   = toDate   || `${year}1231`;

  // Zeile 1: DATEV-Formatbezeichner
  return [
    `"EXTF";700;21;"Buchungsstapel";7;${created};;;;"InvoiceApp";"1.0";;${beraterNr};${mandantenNr};${year};${from};${to};-1;0;;0;EUR;;`,
    // Zeile 2: Spaltenköpfe (DATEV EXTF Buchungsstapel)
    [
      "Umsatz (ohne Soll/Haben-Kz)",
      "Soll/Haben-Kennzeichen",
      "WKZ Umsatz",
      "Kurs",
      "Basis-Umsatz",
      "WKZ Basis-Umsatz",
      "Konto",
      "Gegenkonto (ohne BU-Schlüssel)",
      "BU-Schlüssel",
      "Belegdatum",
      "Belegfeld 1",
      "Belegfeld 2",
      "Skonto",
      "Buchungstext",
      "Postensperre",
      "Diverse Adressnummer",
      "Geschäftspartnerbank",
      "Sachverhalt",
      "Zinssperre",
      "Beleglink",
      "Beleginfo - Art 1",
      "Beleginfo - Inhalt 1",
      "Beleginfo - Art 2",
      "Beleginfo - Inhalt 2",
      "Beleginfo - Art 3",
      "Beleginfo - Inhalt 3",
      "Beleginfo - Art 4",
      "Beleginfo - Inhalt 4",
      "Beleginfo - Art 5",
      "Beleginfo - Inhalt 5",
      "Beleginfo - Art 6",
      "Beleginfo - Inhalt 6",
      "Beleginfo - Art 7",
      "Beleginfo - Inhalt 7",
      "Beleginfo - Art 8",
      "Beleginfo - Inhalt 8",
      "KOST1 - Kostenstelle",
      "KOST2 - Kostenstelle",
      "Kost-Menge",
      "EU-Land u. UStID",
      "EU-Steuersatz",
      "Abw. Versteuerungsart",
      "Sachverhalt L+L",
      "Funktionsergänzung L+L",
      "BU 49 Hauptfunktionstyp",
      "BU 49 Hauptfunktionsnummer",
      "BU 49 Funktionsergänzung",
      "Zusatzinformation - Art 1",
      "Zusatzinformation - Inhalt 1",
      "Zusatzinformation - Art 2",
      "Zusatzinformation - Inhalt 2",
    ].join(";"),
  ].join("\r\n");
}

// ─── DATEV Buchungszeile aus Rechnung ─────────────────────────────────────────
// Konto-Zuordnung (vereinfacht, sollte mit Steuerberater abgestimmt werden):
//   Erlöse 19% MwSt → 8400 (SKR 03) / 4400 (SKR 04)
//   Erlöse  7% MwSt → 8300 (SKR 03) / 4300 (SKR 04)
//   Erlöse  0% MwSt → 8200 (SKR 03) / 4200 (SKR 04)
//   Kleinunternehmer → 8000 (SKR 03) / 4000 (SKR 04)
//   Forderungen     → 1400 (SKR 03) / 1400 (SKR 04)
function invoiceToDATEVRow(inv, accountingScheme = "SKR03") {
  const isKlein = inv.klein ?? false;
  const meta    = inv.meta || {};
  const totals  = inv.totals || { net: 0, vat: 0, gross: 0 };
  const items   = inv.items || [];

  // Vereinfacht: eine Zeile pro Rechnung (Brutto auf Debitorenkonto)
  // Professionell: separate Zeilen pro MwSt-Satz — nach Input I-09 verfeinern
  const buSchluessel = isKlein ? "" : (
    items.some(i => i.vatRate === "19%") ? "9" :  // 19% → automatische BU
    items.some(i => i.vatRate === "7%")  ? "2" :  // 7%
    "" // 0% / steuerfrei
  );

  const erloesKonto = accountingScheme === "SKR03"
    ? (isKlein ? "8000" : items.some(i => i.vatRate === "19%") ? "8400" : items.some(i => i.vatRate === "7%") ? "8300" : "8200")
    : (isKlein ? "4000" : items.some(i => i.vatRate === "19%") ? "4400" : items.some(i => i.vatRate === "7%") ? "4300" : "4200");

  const belegDatum = meta.invoiceDate ? meta.invoiceDate.slice(5).replace("-", "") : ""; // DDMM

  const row = [
    amt(totals.gross),   // Umsatz
    "H",                 // Soll/Haben (H = Haben = Erlös)
    "EUR",               // Währung
    "",                  // Kurs
    "",                  // Basis-Umsatz
    "",                  // WKZ Basis
    "1400",              // Konto (Forderungen aus LuL)
    erloesKonto,         // Gegenkonto (Erlöse)
    buSchluessel,        // BU-Schlüssel
    belegDatum,          // Belegdatum DDMM
    esc(meta.number),    // Belegfeld 1 (Rechnungsnummer)
    "",                  // Belegfeld 2
    "",                  // Skonto
    esc(inv.recipient?.name?.slice(0, 30) || ""), // Buchungstext
    ...Array(37).fill(""), // restliche Felder leer
  ];

  return row.join(";");
}

// ─── DATEV Export ─────────────────────────────────────────────────────────────
export function generateDATEVExport(invoices, options = {}) {
  const { beraterNr = "", mandantenNr = "", year = new Date().getFullYear(), accountingScheme = "SKR03" } = options;
  const deInvoices = invoices.filter(inv => inv.lang === "de");

  if (!deInvoices.length) return null;

  const header = buildDATEVHeader({ beraterNr, mandantenNr, year });
  const rows   = deInvoices.map(inv => invoiceToDATEVRow(inv, accountingScheme)).join("\r\n");
  const csv    = header + "\r\n" + rows;

  const blob     = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
  const url      = URL.createObjectURL(blob);
  const filename = `EXTF_Buchungen_${year}.csv`;
  Object.assign(document.createElement("a"), { href: url, download: filename }).click();
  URL.revokeObjectURL(url);

  return { count: deInvoices.length, filename };
}

// ─── Beleg-Übersicht CSV ──────────────────────────────────────────────────────
export function generateReceiptCSV(receipts, { year, lang = "de" }) {
  const isDE = lang === "de";
  const filtered = receipts.filter(r => {
    if (!r.date) return false;
    return new Date(r.date).getFullYear() === year;
  });

  const header = [
    isDE ? "Datum"        : "Date",
    isDE ? "Betrag"       : "Amount",
    isDE ? "Kategorie"    : "Category",
    isDE ? "Notiz"        : "Note",
    isDE ? "Händler"      : "Merchant",
  ].join(";");

  const rows = filtered.map(r => [
    r.date || "",
    (parseFloat(r.amount) || 0).toFixed(2).replace(".", ","),
    esc(r.category || ""),
    esc(r.note || ""),
    esc(r.merchant || ""),
  ].join(";"));

  const total = filtered.reduce((a, r) => a + (parseFloat(r.amount) || 0), 0);
  const sumRow = [
    isDE ? "GESAMT" : "TOTAL",
    total.toFixed(2).replace(".", ","),
    "", "", "",
  ].join(";");

  return "\uFEFF" + [header, ...rows, "", sumRow].join("\r\n");
}

// ─── ZIP-Archiv mit Belegen ───────────────────────────────────────────────────
// Hinweis: JSZip wird als CDN-Skript geladen (cdnjs.cloudflare.com/ajax/libs/jszip)
// npm: npm install jszip

export async function generateBelegZIP(receipts, { year, lang = "de" }) {
  const JSZip = window.JSZip;
  if (!JSZip) throw new Error("JSZip not loaded — add to index.html: cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js");

  const zip = new JSZip();
  const isDE = lang === "de";
  const folderName = `${isDE ? "Belege" : "Receipts"}_${year}`;
  const folder = zip.folder(folderName);

  // Übersicht CSV
  const csv = generateReceiptCSV(receipts, { year, lang });
  folder.file(isDE ? `Uebersicht_${year}.csv` : `Summary_${year}.csv`, csv);

  // Beleg-Bilder (falls als Base64 vorhanden)
  const filtered = receipts.filter(r => r.date && new Date(r.date).getFullYear() === year);
  let imgCount = 0;
  for (const r of filtered) {
    if (r.imgUrl && r.imgUrl.startsWith("data:")) {
      const base64 = r.imgUrl.split(",")[1];
      const ext    = r.imgUrl.includes("png") ? "png" : "jpg";
      const name   = `${r.date || "unbekannt"}_${(r.category || "beleg").slice(0, 20)}_${String(++imgCount).padStart(3, "0")}.${ext}`;
      folder.file(name, base64, { base64: true });
    }
  }

  const blob     = await zip.generateAsync({ type: "blob", compression: "DEFLATE", compressionOptions: { level: 6 } });
  const url      = URL.createObjectURL(blob);
  const filename = `${folderName}.zip`;
  Object.assign(document.createElement("a"), { href: url, download: filename }).click();
  URL.revokeObjectURL(url);

  return { receipts: filtered.length, images: imgCount, filename };
}
