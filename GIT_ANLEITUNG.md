# Quitt — Git Setup

## 1. GitHub Repo anlegen

github.com → **New repository** → Name: `quitt` → **Public** → kein README, kein .gitignore → **Create**

---

## 2. Dateien strukturieren

```
quitt/
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── vite.config.js
├── README.md
├── supabase_schema.sql
├── public/
│   ├── index.html        ← Landing Page
│   ├── manifest.json
│   └── sw.js
├── src/
│   ├── main.jsx
│   ├── QuittApp.jsx
│   ├── components/
│   │   ├── AuthGate.jsx
│   │   ├── Dashboard.jsx
│   │   ├── ERechnungPanel.jsx
│   │   ├── InvoicePDF.jsx
│   │   ├── LogoUpload.jsx
│   │   ├── OCRScanner.jsx
│   │   ├── SyncBanner.jsx
│   │   └── UpgradeModal.jsx
│   └── lib/
│       ├── auth.js
│       ├── datev.js
│       ├── erechnung.js
│       ├── ocr.js
│       ├── pwa.js
│       ├── stripe.js
│       └── supabase.js
└── supabase/
    └── functions/
        ├── create-checkout/index.ts
        ├── ocr-receipt/index.ts
        └── stripe-webhook/index.ts
```

---

## 3. Commit & Push

```bash
git init
git remote add origin https://github.com/DEIN-USERNAME/quitt.git
git add .
git commit -m "Quitt — invoice app for German Selbstständige and US freelancers

React + Vite PWA with dark design system (Lora + Geist, 22 components,
D. token architecture). Bilingual DE/EN, §14 UStG + IRS compliant.

Stack: Supabase (PostgreSQL + RLS) · Clerk (JWT auth) · @react-pdf/renderer
· claude-3-haiku OCR via Edge Function · Stripe · ZUGFeRD/XRechnung 2027
· DATEV EXTF export · Service Worker · Web App Manifest"
git push -u origin main
```

---

## 4. Lokale Entwicklung

```bash
npm install
cp .env.example .env
# .env mit Keys füllen (siehe .env.example)
npm run dev
# → http://localhost:5173
```

---

## 5. Vercel

1. vercel.com → Import → GitHub Repo `quitt`
2. Settings → Environment Variables → 3 Keys aus `.env` eintragen
3. Deploy

---

## 6. PWA Icons (vor erstem Nutzer)

public/icons/ — 5 PNG-Dateien: 72 · 96 · 128 · 192 · 512px
Schnellste Methode: **realfavicongenerator.net**
