# Quitt

**§14 UStG konforme Rechnungen für Selbstständige und Freelancer.**

A bilingual (DE/EN) invoicing PWA built for German Selbstständige and US freelancers. Currently in active development — the receipt scanner is shipping first.

---

## What it does

- Create §14 UStG compliant invoices (DE) and IRS-compliant invoices (US)
- Scan receipts via AI OCR (claude-3-haiku via Supabase Edge Function)
- Export to DATEV EXTF format for German accountants
- Generate ZUGFeRD 2.3 / XRechnung 3.0 (mandatory for DE B2B from Jan 2027)
- Voice input: dictate invoice details, app fills the fields
- Runs as a PWA — installable on Android home screen, no app store

## Tech stack

| Layer | Choice | Why |
|-------|--------|-----|
| Frontend | React + Vite | — |
| Styling | CSS-in-JS design tokens | Dark theme, Lora + Geist typography |
| Auth | Clerk | JWT bridged to Supabase RLS |
| Database | Supabase (PostgreSQL) | Row-level security per user |
| OCR | claude-3-haiku via Supabase Edge Function | API key never in browser |
| PDF | @react-pdf/renderer | Clean layout, logo support |
| E-Invoice | Custom ZUGFeRD/XRechnung XML generator | EN 16931 compliant |
| DATEV | Custom EXTF v700 CSV generator | — |
| Payments | Stripe (coming) | Hosted checkout, no PCI scope |
| Hosting | Vercel | — |
| PWA | Service Worker + Web App Manifest | Offline support, install prompt |

## Project structure

```
quitt/
├── src/
│   ├── components/
│   │   ├── AuthGate.jsx          # Clerk login/signup modal
│   │   ├── SyncBanner.jsx        # Auth + sync status
│   │   ├── OCRScanner.jsx        # Receipt scanner UI
│   │   ├── InvoicePDF.jsx        # @react-pdf/renderer document
│   │   ├── LogoUpload.jsx        # Logo upload + resize
│   │   ├── ERechnungPanel.jsx    # ZUGFeRD/XRechnung export UI
│   │   ├── Dashboard.jsx         # Revenue charts (recharts)
│   │   └── UpgradeModal.jsx      # Stripe plan selector
│   ├── lib/
│   │   ├── supabase.js           # DB operations + local→cloud migration
│   │   ├── auth.js               # Clerk JWT → Supabase RLS bridge
│   │   ├── ocr.js                # OCR client (calls Edge Function)
│   │   ├── stripe.js             # Plan definitions + feature flags
│   │   ├── erechnung.js          # ZUGFeRD/XRechnung XML generator
│   │   ├── datev.js              # DATEV EXTF CSV + ZIP export
│   │   └── pwa.js                # SW registration + install prompt
│   └── QuittApp.jsx              # Main app component
├── supabase/
│   └── functions/
│       ├── ocr-receipt/          # OCR Edge Function (Deno)
│       ├── create-checkout/      # Stripe checkout session
│       └── stripe-webhook/       # Stripe → Supabase plan sync
├── public/
│   ├── index.html                # Landing page
│   ├── manifest.json             # PWA manifest
│   └── sw.js                     # Service Worker
├── supabase_schema.sql           # DB schema + RLS policies
└── .env.example                  # Required environment variables
```

## Getting started

### Prerequisites
- Node.js 18+
- Supabase account
- Clerk account
- Anthropic API key (for OCR)

### Setup

```bash
git clone https://github.com/your-username/quitt
cd quitt
npm install
cp .env.example .env
```

Fill in `.env`:
```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
```

Run the SQL schema in Supabase:
```bash
# Supabase Dashboard → SQL Editor → paste supabase_schema.sql → Run
```

Deploy the OCR Edge Function:
```bash
supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
supabase functions deploy ocr-receipt
```

```bash
npm run dev
```

## Roadmap

| Sprint | Status | What |
|--------|--------|------|
| 1 | ✅ Done | PDF export, code refactor |
| 2 | ✅ Done | react-pdf, logo upload, voice field marking, edit function |
| 3 | 🔄 Keys pending | Supabase + Clerk auth, data migration |
| 4 | 🔄 Keys pending | OCR receipt scan (claude-3-haiku) |
| 5 | ⏳ After validation | Stripe paywall |
| 6 | 🔄 Built | ZUGFeRD / XRechnung 2027 |
| 7 | 🔄 Built | DATEV export + ZIP archive |
| 8 | 🔄 Built | Dashboard + charts |
| 9 | 🔄 Built | PWA + service worker |

**Next:** Receipt scanner as a standalone product — same codebase, focused scope.

## License

Private. Not open source.

---

*Disclaimer: This software does not constitute tax or legal advice.*
