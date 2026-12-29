# GATE Verify — 819-Byte Formally Proven WASM Storefront

The standalone dark smoky Swiss-editorial storefront and interactive verification hub for **GATE by ONLY** — powered by a **MedusaJS v2** backend, **Stripe Checkout**, **ProgressEntity + PCHI**, **Offline Ed25519 WASM License Management**, and a **once-per-visitor PDF Lead-Capture Gate** synced directly to Medusa Customers & CRM.

## Key Features

- **819-Byte Formally Proven WASM Kernel Live in Browser:** Zero imports, zero heap, zero traps, `6/6` bitvector laws proven across all 64-bit unsigned inputs (`clever-trust-receipt/1` SHA-256 verified live at boot).
- **Interactive Three.js 3D Verification Hero:** Glowing 8-bit byte nucleus inside a precision cube & geodesic sphere with live flowing messages across 4 operational scenarios.
- **Human-First Live Order Gate (`#verify`):** Animated 3-checkpoint SVG track, interactive sliders, Profit Floor meter with digital ripple 1,000,000-order speed test, and 1-click Auditor Packet export.
- **WASM License Storefront (`#pricing`):** Monthly / Annual billing toggle (`14-Day Pilot`, `Starter`, `Agency Partner`, `Enterprise VPC`, plus `Custom .clvr Formal Kernel`), backed by MedusaJS v2 + Stripe Checkout + automatic Ed25519 key fulfillment.
- **Self-Service License Portal (`My Licenses`):** Returning customers look up active license keys, store allowances, Medusa Order IDs, and expiry dates by work email.
- **PDF Lead-Capture Gate:** Clicking any technical brief opens a sleek lead modal once (`Name`, `Work Email`, `Company`, `Stack`), logs the lead to PostgreSQL + Medusa ONLY CRM Pipeline, and unlocks every PDF immediately.
- **AI-Assisted 5-Minute Adoption (`#adopt`):** Pre-filled translate/adapt prompts for Claude, ChatGPT, Perplexity, and Grok + syntax-highlighted setup guides for MedusaJS v2, Vendure v2/v3, RustCommerce (C/FFI), Embeddable Shadow DOM Widget, and Offline Ed25519 Licensing.

## Quick Start

```bash
cp .env.example .env
npm start
# Open http://127.0.0.1:8782/
```

### Connecting to MedusaJS v2 + Stripe
1. Start your MedusaJS v2 backend (`medusa-onlyos`) on `http://127.0.0.1:9000` (or set `MEDUSA_BACKEND_URL` in `.env`).
2. To enable **Live Stripe Checkout**, set `STRIPE_SECRET_KEY` (and optionally `STRIPE_WEBHOOK_SECRET` + `STRIPE_PRICE_<TIER>_<CYCLE>`) in your Medusa backend `.env`.
3. When `STRIPE_SECRET_KEY` is omitted in local development, the storefront automatically runs in **Stripe Sandbox Mode** so you can test the complete purchase → Medusa Order → CRM Deal → Ed25519 License Key flow locally.
4. Manage issued licenses, sync the 5 WASM tiers into `/app/products`, and review captured PDF leads in **Medusa Admin → ONLY Gate → WASM Store & PDF Leads**.

## Security Note
Private Ed25519 issuer keys (`*.pem`, `.onlyos-keys/`), `.env`, and local lead logs (`*.jsonl`) are strictly git-ignored and must never be committed to this repository.
