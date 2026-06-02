// src/components/OCRScanner.jsx
// ─── Beleg-Scanner mit OCR ────────────────────────────────────────────────────
// Props:
//   isDE        — boolean
//   userPlan    — "free" | "solo" | "pro"
//   onResult    — ({ amount, date, category, note, merchant }) => void
//   onError     — (message) => void

import { useState, useRef } from "react";
import { scanReceipt, fileToBase64, getMediaType } from "../lib/ocr";

const C = {
  teal:      "#0F766E",
  tealBg:    "#F0FDFA",
  tealLight: "#CCFBF1",
  warn:      "#B45309",
  warnBg:    "#FFFBEB",
  border:    "#E4E4DF",
  muted:     "#78786E",
  danger:    "#DC2626",
  dangerBg:  "#FEF2F2",
};

const s = {
  wrap:       { marginBottom: 14 },
  uploadArea: { border: `2px dashed ${C.border}`, borderRadius: 12, padding: "20px 16px", textAlign: "center", cursor: "pointer", color: C.muted, fontSize: 13, transition: "border-color 0.2s, background 0.2s" },
  uploadOver: { border: `2px dashed ${C.teal}`, background: C.tealBg },
  preview:    { position: "relative", marginBottom: 10 },
  previewImg: { width: "100%", borderRadius: 10, maxHeight: 200, objectFit: "cover", display: "block" },
  removeBtn:  { position: "absolute", top: 6, right: 6, background: "rgba(0,0,0,0.5)", border: "none", color: "#fff", borderRadius: 20, padding: "2px 8px", cursor: "pointer", fontSize: 12 },
  scanBtn:    { width: "100%", padding: "10px", fontSize: 14, fontWeight: 600, background: C.tealBg, color: C.teal, border: `1.5px solid ${C.teal}`, borderRadius: 10, cursor: "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 },
  scanBtnDis: { opacity: 0.5, cursor: "not-allowed" },
  result:     { background: C.tealBg, border: `1px solid ${C.tealLight}`, borderRadius: 10, padding: "10px 12px", fontSize: 13, color: C.teal },
  resultRow:  { display: "flex", justifyContent: "space-between", padding: "2px 0" },
  proGate:    { background: C.warnBg, border: `1px solid #FDE68A`, borderRadius: 10, padding: "12px 14px", fontSize: 13, color: C.warn },
  spinner:    { display: "inline-block", width: 16, height: 16, border: `2px solid ${C.tealLight}`, borderTopColor: C.teal, borderRadius: "50%", animation: "spin 0.8s linear infinite" },
};

export default function OCRScanner({ isDE, userPlan = "free", lang = "de", onResult, onError }) {
  const [file, setFile]         = useState(null);
  const [preview, setPreview]   = useState(null);
  const [scanning, setScanning] = useState(false);
  const [result, setResult]     = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef(null);

  const isPro    = userPlan === "pro";
  const canScan  = isPro && file && !scanning;

  const handleFile = async f => {
    if (!f || !f.type.startsWith("image/")) return;
    setFile(f);
    setResult(null);
    const url = URL.createObjectURL(f);
    setPreview(url);
  };

  const handleDrop = e => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  };

  const scan = async () => {
    if (!canScan) return;
    setScanning(true);
    setResult(null);
    try {
      const base64    = await fileToBase64(file);
      const mediaType = getMediaType(file);
      const data      = await scanReceipt({ imageBase64: base64, mediaType, lang });
      if (!data) throw new Error(isDE ? "OCR fehlgeschlagen" : "OCR failed");
      setResult(data);
      onResult?.(data);
    } catch (err) {
      onError?.(err.message);
    } finally {
      setScanning(false);
    }
  };

  const reset = () => {
    setFile(null);
    setPreview(null);
    setResult(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  // Pro-Gate: Nutzer ohne Pro-Plan sieht Upload-Bereich aber keinen Scan-Button
  if (!isPro) {
    return (
      <div style={s.wrap}>
        <div style={s.proGate}>
          <strong>✦ {isDE ? "OCR-Scan" : "OCR Scan"}</strong>
          <p style={{ margin: "6px 0 0", fontSize: 12, lineHeight: 1.5 }}>
            {isDE
              ? "Belege automatisch scannen ist im Pro-Plan (12 €/Mo) verfügbar. Upgrade um Beträge, Datum und Kategorie automatisch zu erkennen."
              : "Automatic receipt scanning is available in the Pro plan ($14/mo). Upgrade to auto-detect amounts, dates, and categories."}
          </p>
          <button
            style={{ marginTop: 10, padding: "6px 14px", fontSize: 12, fontWeight: 600, background: C.warn, color: "#fff", border: "none", borderRadius: 8, cursor: "pointer", fontFamily: "inherit" }}
            onClick={() => window.sendPrompt?.("Wie kann ich auf den Pro-Plan upgraden?")}
          >
            {isDE ? "Pro-Plan ansehen →" : "See Pro plan →"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={s.wrap}>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>

      <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={e => handleFile(e.target.files[0])} capture="environment"/>

      {preview ? (
        <div style={s.preview}>
          <img src={preview} alt={isDE ? "Beleg-Vorschau" : "Receipt preview"} style={s.previewImg}/>
          <button style={s.removeBtn} onClick={reset}>✕</button>
        </div>
      ) : (
        <div
          style={{ ...s.uploadArea, ...(dragOver ? s.uploadOver : {}) }}
          onClick={() => fileRef.current?.click()}
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          role="button"
          aria-label={isDE ? "Beleg hochladen" : "Upload receipt"}
        >
          <div style={{ fontSize: 28, marginBottom: 6 }}>📷</div>
          <div style={{ fontWeight: 500 }}>{isDE ? "Beleg fotografieren oder hochladen" : "Take photo or upload receipt"}</div>
          <div style={{ fontSize: 11, marginTop: 4, color: C.border }}>JPG, PNG, WEBP</div>
        </div>
      )}

      {file && !result && (
        <button style={{ ...s.scanBtn, ...(canScan ? {} : s.scanBtnDis) }} onClick={scan} disabled={!canScan}>
          {scanning
            ? <><span style={s.spinner}/>{isDE ? "Wird gescannt…" : "Scanning…"}</>
            : <>{isDE ? "🔍 Beleg automatisch ausfüllen" : "🔍 Auto-fill from receipt"}</>
          }
        </button>
      )}

      {result && (
        <div style={s.result}>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>✓ {isDE ? "Erkannt:" : "Detected:"}</div>
          {result.amount   != null && <div style={s.resultRow}><span>{isDE ? "Betrag" : "Amount"}</span><strong>{result.amount} {result.currency}</strong></div>}
          {result.date               && <div style={s.resultRow}><span>{isDE ? "Datum" : "Date"}</span><strong>{result.date}</strong></div>}
          {result.category           && <div style={s.resultRow}><span>{isDE ? "Kategorie" : "Category"}</span><strong>{result.category}</strong></div>}
          {result.merchant           && <div style={s.resultRow}><span>{isDE ? "Händler" : "Merchant"}</span><strong>{result.merchant}</strong></div>}
          {result.note               && <div style={s.resultRow}><span>{isDE ? "Notiz" : "Note"}</span><span style={{ textAlign: "right", maxWidth: 180, fontSize: 12 }}>{result.note}</span></div>}
          <p style={{ fontSize: 11, marginTop: 8, color: C.teal, opacity: 0.8 }}>
            {isDE ? "⚠ Bitte alle Felder prüfen bevor du speicherst." : "⚠ Please verify all fields before saving."}
          </p>
        </div>
      )}
    </div>
  );
}
