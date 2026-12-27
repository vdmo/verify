# ONLYOS Commercial & Evaluation License (`LicenseRef-ONLYOS-Commercial-1.0`)

Copyright (c) 2026 ONLYOS. All rights reserved.

> *Note: This template is provided for commercial product structuring. Have qualified legal counsel review before executing binding enterprise MSAs.*

## 1. Scope
This license governs the ONLYOS Enterprise B2B Commerce & AI Governance Suite, including:
- The formally verified CleverLang equilibrium & margin-floor kernel (`onlyos_margin_gate.clvr`, `onlyos_margin_gate.wasm`, `onlyos_margin_gate.c`, `receipt.json`),
- MedusaJS v2, Vendure v2/v3, and RustCommerce ONLYOS adapters,
- PrimeSwarm, ProgressEntity, CFO Financial & Margin Firewall, Messy RFQ Intake, ERP Shadow-Drift Reconciler, MCP/UCP B2B Endpoint, and EU AI Act / ISO 42001 / SOC 2 Auditor Packet modules.

## 2. Free 14-Day Evaluation & Pilot Grant
Without a paid production key (or with a time-boxed `PILOT_14D` offline Ed25519 license key), you are granted a non-exclusive, non-transferable license for **14 days** to:
- Install and evaluate ONLYOS on **one (1) staging or pilot catalog/workflow**,
- Inspect `onlyos_margin_gate.clvr` and independently verify `receipt.json` (`clever-trust-receipt/1`) and the SHA-256 hash of `onlyos_margin_gate.wasm`,
- Present pilot findings internally to CTO, CFO, Legal, and InfoSec stakeholders.

## 3. Commercial Production & Agency Partner Licensing
Production deployment, multi-tenant operation, or resale/deployment to agency clients requires an active paid **ONLYOS Commercial License** (`STARTER`, `AGENCY_PARTNER`, or `ENTERPRISE_VPC`) issued via an offline Ed25519-signed `ONLYOS_LICENSE_KEY`.

- **Zero Phone-Home / Air-Gap Guarantee:** License keys are verified 100% offline using Ed25519 public-key cryptography. ONLYOS never transmits customer order, pricing, or catalog data to external licensing servers.
- **WASM Cryptographic Binding:** Each license key binds to the verified SHA-256 digest of `onlyos_margin_gate.wasm` (`bound_wasm_sha256`), ensuring tamper-evident integrity for SOC 2 and EU AI Act Article 15 audits.

## 4. Restrictions
Except as expressly permitted by an active Commercial License or mandatory law, you may not:
- Resell, sublicense, or offer ONLYOS as a competing managed governance/verification SaaS,
- Strip, bypass, or falsify `clever-trust-receipt/1` or EU AI Act / SOC 2 audit attestations,
- Distribute modified versions of `onlyos_margin_gate.wasm` under the ONLYOS name or trust receipt.

## 5. Third-Party Toolchain Attribution
`onlyos_margin_gate.wasm` and `onlyos_margin_gate.c` are compiled from original ONLYOS `.clvr` source code using the CleverLang compiler (licensed under Apache License 2.0 with LLVM Exceptions).

## 6. Licensing Inquiries
To request an `AGENCY_PARTNER` or `ENTERPRISE_VPC` license key, contact ONLYOS Commercial Licensing.
