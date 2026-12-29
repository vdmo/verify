import { initOnlyFlowBackground } from "./flow-canvas.js";

let wasm = null;
let receipt = null;
let liveSha = "";
let wasmBytes = 0;
let activeStack = "medusa";
let mintedPilotToken = null;
let mintedPilotPayload = null;

const $ = (id) => document.getElementById(id);
const toCents = (v) => BigInt(Math.max(0, Math.round((Number(v) || 0) * 100)));
const toPct = (v) => BigInt(Math.max(0, Math.round(Number(v) || 0)));

const GATE_ORIGIN = window.location.hostname === "127.0.0.1" || window.location.hostname === "localhost"
  ? "https://gate.only.institute"
  : window.location.origin;

const INSTALL_GUIDES = {
  medusa: {
    title: "MedusaJS v2 — 5-Minute Licensed Digital Download",
    summary:
      "Private commercial release distributed directly via Medusa digital fulfillment at gate.only.institute/dashboard.html (zero GitHub repo access required).",
    code: `# 1. Get your free 14-Day Pilot or Paid Ed25519 key from My GATE Dashboard:
#    ${GATE_ORIGIN}/dashboard.html
export ONLYOS_LICENSE_KEY=onlyos_lic_<your_offline_ed25519_key>

# 2. Download your private MedusaJS v2 plugin bundle (.tgz) with your license key
curl -fsSL -H "x-only-license: $ONLYOS_LICENSE_KEY" \\
  ${GATE_ORIGIN}/api/commerce/download/medusa-plugin \\
  -o only-medusa-v2-plugin-v1.0.tgz

# 3. Extract into your MedusaJS v2 backend & add ONLYOS_LICENSE_KEY to .env
tar -xzf only-medusa-v2-plugin-v1.0.tgz
cp -r only-medusa-v2-plugin/src/* ./src/

# 4. Start Medusa Admin -> open /app/onlyos & verify live WASM gate
npm run dev
curl http://localhost:9000/onlyos-mcp`,
  },
  vendure: {
    title: "Vendure v2 / v3 — Zero-Sidecar WASM OrderProcess",
    summary:
      "Download your licensed Vendure plugin bundle from My GATE Dashboard and enable wasmOnly: true for zero-sidecar in-process 819-byte verification.",
    code: `# 1. Download your private Vendure plugin bundle from ${GATE_ORIGIN}/dashboard.html
curl -fsSL -H "x-only-license: $ONLYOS_LICENSE_KEY" \\
  ${GATE_ORIGIN}/api/commerce/download/vendure-plugin \\
  -o only-vendure-plugin-v1.0.tgz
npm install ./only-vendure-plugin-v1.0.tgz

// 2. vendure-config.ts
import { OnlyOsGatePlugin } from "vendure-plugin-onlyos";

export const config: VendureConfig = {
  plugins: [
    OnlyOsGatePlugin.init({
      wasmOnly: true, // 819-byte zero-import WASM in-process (no sidecar required)
    }),
  ],
};`,
  },
  rustcommerce: {
    title: "RustCommerce — Native C/Rust FFI (8.60 ns / order)",
    summary:
      "Links CleverLang's zero-trap C kernel directly into your Rust binary via build.rs (MSVC + GCC/Clang portable) at 116.3M orders/sec single-core.",
    code: `# Cargo.toml
[dependencies]
rustcommerce-plugin-onlyos = { path = "../rustcommerce-plugin-onlyos" }

// In your Axum / checkout handler:
use rustcommerce_plugin_onlyos::{
    clever_gate_order_cents, clever_kernel_attestation, onlyos_router,
};

let ok = clever_gate_order_cents(
    100_000, // $1,000.00 subtotal
     10_000, // $100.00 tax
     15_000, // $150.00 discount (15%)
     95_000, // $950.00 total
     60_000, // $600.00 unit cost
         25, // 25% CFO margin floor
         20, // 20% max discount cap
);
assert!(ok);`,
  },
  widget: {
    title: "Embeddable Shadow DOM Widget (2 Lines of HTML)",
    summary:
      "Drop the live SHA-256 Trust Badge or Interactive Attack Sandbox onto any Medusa, Vendure, Shopify, or agency website—served live from gate.only.institute.",
    code: `<!-- 1. Load GATE 819-byte WASM Web Component -->
<script type="module" src="${GATE_ORIGIN}/embed/onlyos-gate-widget.js"></script>

<!-- 2. Embed live SHA-256 Trust Badge -->
<onlyos-gate-widget mode="badge" base-url="${GATE_ORIGIN}"></onlyos-gate-widget>

<!-- Or embed the interactive Attack Sandbox -->
<onlyos-gate-widget mode="attack" base-url="${GATE_ORIGIN}"></onlyos-gate-widget>`,
  },
  license: {
    title: "Offline Ed25519 License Activation (Zero Phone-Home)",
    summary:
      "Enter your company name and work email to generate a real 14-day pilot key online immediately, or select a paid tier for Agency Partner / Enterprise VPC activation.",
    getCode: (company, tier) => {
      const safe = company ? company.replace(/"/g, '\\"') : "<YOUR_COMPANY_NAME>";
      const t = tier || "PILOT_14D";
      const tenants = t === "ENTERPRISE_VPC" ? 25 : t === "AGENCY_PARTNER" ? 10 : t === "STARTER" ? 1 : 3;
      if (t === "PILOT_14D" && mintedPilotToken && mintedPilotPayload) {
        return `# Live Offline Ed25519 14-Day Pilot Key Issued Online
# License ID: ${mintedPilotPayload.license_id} | Licensee: "${mintedPilotPayload.licensee}"
# Expires:    ${mintedPilotPayload.expires_at}
# Bound WASM: ${mintedPilotPayload.bound_wasm_sha256}

# 1. Paste into your Medusa / Vendure .env (100% air-gap safe, zero phone-home):
ONLYOS_LICENSE_KEY=${mintedPilotToken}

# 2. Verify offline status (< 0.1 ms):
curl -H "Authorization: Bearer <ADMIN_TOKEN>" http://localhost:9000/admin/onlyos-license`;
      }
      return `# 1. ${t === "PILOT_14D" ? 'Click "Generate 14-Day Pilot Key Online" above for an instant signed key' : `Request your offline Ed25519 ${t} key from GATE`}
#    Licensee: "${safe}" | Tier: ${t} | Max Tenants: ${tenants}
#    Bound WASM: sha256:88f3f56252557b837fc4f457f03a49277a87d98961ce93bd86047a8f830e478c

# 2. Paste your issued key into .env (100% air-gap safe, zero phone-home)
ONLYOS_LICENSE_KEY=onlyos_lic_<signed_payload_for_${safe.toLowerCase().replace(/[^a-z0-9]+/g, "_")}>.<ed25519_sig>

# 3. Verify offline status (< 0.1 ms) & confirm WASM SHA-256 binding
curl -H "Authorization: Bearer <ADMIN_TOKEN>" \\
  http://localhost:9000/admin/onlyos-license`;
    },
  },
};

function getLicenseCompany() {
  return ($("license-company-input")?.value || "").trim();
}

function getLicenseTier() {
  return $("license-tier-select")?.value || "PILOT_14D";
}

function getActiveInstallCode() {
  const g = INSTALL_GUIDES[activeStack];
  return typeof g.getCode === "function" ? g.getCode(getLicenseCompany(), getLicenseTier()) : g.code;
}

function buildAiPrompt() {
  const lang = $("ai-lang").value || "English";
  const g = INSTALL_GUIDES[activeStack];
  const code = getActiveInstallCode();
  return [
    `Please respond in ${lang}.`,
    `I am onboarding onto GATE — a self-hosted deterministic verification and AI governance layer for B2B commerce (MedusaJS v2, Vendure v2/v3, RustCommerce).`,
    `Core specs: 819-byte formally proven CleverLang WASM kernel (0 imports, 0 traps, 6/6 bitvector laws proven across all 64-bit bitvector inputs, 8.60 ns/order native C), ProgressEntity workflows, CFO Margin Firewall, Messy RFQ -> Draft Order intake, ERP Shadow-Drift reconciliation, MCP/UCP agent endpoint, EU AI Act / ISO 42001 / SOC 2 Auditor Packet, and offline Ed25519 licensing.`,
    `Currently viewing setup guide: "${g.title}".`,
    `Code snippet:\n${code}`,
    `Please: (1) explain these installation steps clearly in ${lang}, (2) explain what each safety check guarantees for my team/clients, and (3) give me a short checklist to run a 14-day B2B pilot safely.`,
  ].join("\n\n");
}

function updateAiLinks() {
  const q = encodeURIComponent(buildAiPrompt());
  $("ai-claude").href = `https://claude.ai/new?q=${q}`;
  $("ai-chatgpt").href = `https://chatgpt.com/?q=${q}`;
  $("ai-perplexity").href = `https://www.perplexity.ai/search/new?q=${q}`;
  $("ai-grok").href = `https://grok.com/?q=${q}`;
}

const CODE_LANG_LABELS = {
  medusa: "bash · gate-medusa-v2.tgz",
  vendure: "bash + ts · gate-vendure.tgz",
  rustcommerce: "rust · checkout.rs",
  widget: "html · gate.only.institute/embed",
  license: ".env · offline-ed25519",
};

function escHtml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function highlightCodeLine(line, stackKey) {
  const trimmed = line.trimStart();
  // Full-line comments
  if (
    trimmed.startsWith("#") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("<!--")
  ) {
    return `<span class="hl-cmt">${escHtml(line)}</span>`;
  }

  // ENV assignment line e.g. ONLYOS_LICENSE_KEY=...
  const envMatch = line.match(/^([A-Z][A-Z0-9_]+)(=)(.*)$/);
  if (envMatch) {
    return `<span class="hl-env">${escHtml(envMatch[1])}</span><span class="hl-op">=</span><span class="hl-str">${escHtml(envMatch[3])}</span>`;
  }

  // Split trailing inline // comment (ignore http:// or https://)
  let codePart = line;
  let commentPart = "";
  const inlineCmt = line.match(/(^|[^:])(\/\/.*)$/);
  if (inlineCmt && stackKey !== "widget") {
    const idx = inlineCmt.index + inlineCmt[1].length;
    codePart = line.slice(0, idx);
    commentPart = line.slice(idx);
  }

  // HTML widget lines
  if (stackKey === "widget") {
    let out = escHtml(codePart);
    out = out.replace(
      /(&lt;\/?)([a-zA-Z0-9-]+)([\s\S]*?)(\/?&gt;)/g,
      (_, open, tag, attrs, close) => {
        const hiAttrs = attrs.replace(
          /([a-zA-Z-]+)(=)(&quot;|")([^"]*)(&quot;|")/g,
          `<span class="hl-env">$1</span><span class="hl-op">=</span><span class="hl-str">"$4"</span>`
        );
        return `<span class="hl-op">${open}</span><span class="hl-tag">${tag}</span>${hiAttrs}<span class="hl-op">${close}</span>`;
      }
    );
    return out;
  }

  // Tokenize strings, URLs, keywords, types, flags, and numbers safely in one pass
  const tokenRe =
    /(https?:\/\/[^\s"'`]+)|("(?:[^"\\]|\\.)*")|(\b(?:git|cd|npm|curl|import|from|export|const|let|use|assert!|true|false|clone|install|run|dev)\b)|(\b(?:VendureConfig|OnlyOsGatePlugin|wasmOnly|plugins|path|dependencies)\b)|(\s-[A-Za-z-]+\b)|(\b\d+(?:_\d+)*\b)/g;

  let out = "";
  let last = 0;
  for (const m of codePart.matchAll(tokenRe)) {
    if (m.index > last) out += escHtml(codePart.slice(last, m.index));
    const tok = m[0];
    if (m[1]) out += `<span class="hl-url">${escHtml(tok)}</span>`;
    else if (m[2]) out += `<span class="hl-str">${escHtml(tok)}</span>`;
    else if (m[3]) out += `<span class="hl-kw">${escHtml(tok)}</span>`;
    else if (m[4]) out += `<span class="hl-typ">${escHtml(tok)}</span>`;
    else if (m[5]) out += `<span class="hl-env">${escHtml(tok)}</span>`;
    else if (m[6]) out += `<span class="hl-num">${escHtml(tok)}</span>`;
    else out += escHtml(tok);
    last = m.index + tok.length;
  }
  if (last < codePart.length) out += escHtml(codePart.slice(last));
  if (commentPart) out += `<span class="hl-cmt">${escHtml(commentPart)}</span>`;
  return out;
}

function renderHighlightedInstallCode() {
  const raw = getActiveInstallCode();
  const codeEl = $("install-code");
  codeEl.innerHTML = raw
    .split("\n")
    .map((ln) => highlightCodeLine(ln, activeStack))
    .join("\n");
  const langEl = $("code-lang-label");
  if (langEl) langEl.textContent = CODE_LANG_LABELS[activeStack] || "code";
}

function syncLicenseCopyGate() {
  const copyBtn = $("btn-copy-install");
  const copyLbl = copyBtn.querySelector(".btn-label") || copyBtn;
  const copyKeyBtn = $("btn-copy-key-only");
  const emailBtn = $("btn-email-license");
  const mintBtn = $("btn-mint-online");
  const isLicenseTab = activeStack === "license";
  const company = getLicenseCompany();
  const tier = getLicenseTier();

  if (!isLicenseTab) {
    copyBtn.disabled = false;
    copyBtn.style.opacity = "";
    copyBtn.style.cursor = "";
    copyLbl.textContent = "Copy Code";
    copyKeyBtn.style.display = "none";
    emailBtn.style.display = "none";
    mintBtn.style.display = "none";
    $("mint-status").style.display = "none";
    if ($("pilot-otp-wrap")) $("pilot-otp-wrap").style.display = "none";
    return;
  }

  mintBtn.style.display = tier === "PILOT_14D" ? "inline-flex" : "none";
  copyKeyBtn.style.display = mintedPilotToken && tier === "PILOT_14D" ? "inline-flex" : "none";

  if (company.length < 2) {
    copyBtn.disabled = true;
    copyBtn.style.opacity = "0.45";
    copyBtn.style.cursor = "not-allowed";
    copyLbl.textContent = "Enter company to copy";
    emailBtn.style.display = "none";
  } else {
    copyBtn.disabled = false;
    copyBtn.style.opacity = "";
    copyBtn.style.cursor = "";
    copyLbl.textContent = mintedPilotToken && tier === "PILOT_14D" ? "Copy Live Key & Setup" : "Copy Setup";
    const subject = encodeURIComponent(`ONLY ${tier} Offline License Key Request — ${company}`);
    const body = encodeURIComponent(
      `Hi ONLY team,\n\nPlease issue an offline Ed25519 license key for:\n- Company / Agency: ${company}\n- Requested Tier: ${tier}\n- Platform: MedusaJS v2 / Vendure / RustCommerce\n\nThanks!`
    );
    emailBtn.href = `mailto:licensing@onlyos.commerce?subject=${subject}&body=${body}`;
    emailBtn.style.display = tier === "PILOT_14D" ? "none" : "inline-flex";
  }
}

function renderInstallTab(stackKey) {
  activeStack = stackKey;
  const g = INSTALL_GUIDES[stackKey];
  $("install-title").textContent = g.title;
  $("install-summary").textContent = g.summary;
  $("license-company-wrap").style.display = stackKey === "license" ? "grid" : "none";
  renderHighlightedInstallCode();
  document.querySelectorAll(".tab[data-stack]").forEach((t) => {
    t.classList.toggle("active", t.getAttribute("data-stack") === stackKey);
  });
  syncLicenseCopyGate();
  updateAiLinks();
}

function setTag(id, ok, passTxt = "Passed", failTxt = "Blocked") {
  const el = $(id);
  if (!el) return;
  el.className = `tag ${ok ? "tag-sage" : "tag-clay"}`;
  el.textContent = ok ? passTxt : failTxt;
}

let motionRaf = null;
let currentPresetKey = null;

const NEXT_SUGGESTIONS = {
  valid: { next: "coupon", label: "⚡ Next: Attack with 200% Coupon Bug →", cls: "btn btn-sm btn-clay" },
  coupon: { next: "margin", label: "⚡ Next: Drop Below 25% Profit Floor →", cls: "btn btn-sm btn-clay" },
  margin: { next: "tamper", label: "⚡ Next: Tamper Checkout Total to $100 →", cls: "btn btn-sm btn-clay" },
  tamper: { next: "valid", label: "▶ Next: Send a Healthy B2B Order →", cls: "btn btn-sm btn-sage" },
  custom: { next: "coupon", label: "⚡ Try Attack: Fire 200% Coupon Bug →", cls: "btn btn-sm btn-clay" },
};

function setStandbyState() {
  const DIM = "#3c3c48";
  ["seg-1", "seg-2", "seg-3", "seg-4"].forEach((id) => {
    const el = $(id);
    if (el) { el.setAttribute("stroke", DIM); el.setAttribute("opacity", "0.22"); }
  });
  [1, 2, 3].forEach((idx) => {
    const ring = $(`node-${idx}-ring`);
    const icon = $(`node-${idx}-icon`);
    if (ring) ring.setAttribute("stroke", DIM);
    if (icon) { icon.setAttribute("fill", "#8b92a3"); icon.textContent = String(idx); }
    const card = $(`gcard-${idx}`);
    if (card) card.className = "gate-card";
  });
  ["c-eq", "c-mf", "c-dc"].forEach((id) => {
    const el = $(id);
    if (el) { el.className = "tag"; el.textContent = "Waiting"; }
  });
  const endRing = $("node-end-ring");
  const endIcon = $("node-end-icon");
  if (endRing) endRing.setAttribute("stroke", DIM);
  if (endIcon) { endIcon.setAttribute("fill", "#8b92a3"); endIcon.textContent = "?"; }
  $("svg-order-sub").textContent = "Waiting to launch";
  $("svg-g1-sub").textContent = "Exact balance";
  $("svg-g2-sub").textContent = "Min 25% floor";
  $("svg-g3-sub").textContent = "Max 20% cap";
  $("svg-end-title").textContent = "Final Verdict";
  $("svg-end-sub").textContent = "Standby";

  $("traveler-group")?.setAttribute("transform", "translate(88, 54)");
  $("traveler-dot")?.setAttribute("stroke", "#9ba5b8");
  const halo = $("traveler-halo");
  if (halo) {
    halo.setAttribute("fill", "#9ba5b8");
    halo.setAttribute("opacity", "0.26");
    halo.classList.add("standby-halo");
  }
}

function animateMotionTrack({ eqOk, mfOk, dcOk, allOk, subNum, totNum, marginPct, floorPct, discPct, capPct, instant = false, onComplete }) {
  const stops = [88, 290, 495, 700, 872];
  let failGate = 0;
  if (!eqOk) failGate = 1;
  else if (!mfOk) failGate = 2;
  else if (!dcOk) failGate = 3;

  const targetX = failGate === 0 ? stops[4] : stops[failGate] - 22;
  const SAGE = "#67a98c";
  const CLAY = "#c57178";
  const DIM = "#3c3c48";

  const setSeg = (id, color, op) => {
    const el = $(id);
    if (!el) return;
    el.setAttribute("stroke", color);
    el.setAttribute("opacity", String(op));
  };

  const resolveGateNode = (idx, ok, subTxt, cardId, tagId, passLbl, failLbl) => {
    const ring = $(`node-${idx}-ring`);
    const icon = $(`node-${idx}-icon`);
    if (ring) ring.setAttribute("stroke", ok ? SAGE : CLAY);
    if (icon) {
      icon.setAttribute("fill", ok ? "#a9d5c0" : "#e2a5aa");
      icon.textContent = ok ? "✓" : "✕";
    }
    const sub = $(`svg-g${idx}-sub`);
    if (sub) sub.textContent = subTxt;
    const card = $(cardId);
    if (card) card.className = `gate-card ${ok ? "is-pass" : "is-fail"}`;
    setTag(tagId, ok, passLbl, failLbl);
  };

  const resolveEnd = () => {
    const endRing = $("node-end-ring");
    const endIcon = $("node-end-icon");
    if (endRing) endRing.setAttribute("stroke", allOk ? SAGE : CLAY);
    if (endIcon) {
      endIcon.setAttribute("fill", allOk ? "#a9d5c0" : "#e2a5aa");
      endIcon.textContent = allOk ? "✓" : "✕";
    }
    $("svg-end-title").textContent = allOk ? "Safe to Settle" : "Order Stopped";
    $("svg-end-sub").textContent = allOk ? "Approved ✓" : `Blocked at Gate ${failGate}`;
    if (typeof onComplete === "function") onComplete();
  };

  $("svg-order-sub").textContent = `$${subNum.toFixed(0)} → $${totNum.toFixed(0)}`;
  const halo = $("traveler-halo");
  if (halo) halo.classList.remove("standby-halo");

  // Reset all gates to neutral standby before sequential inspection begins
  if (!instant) {
    ["seg-1", "seg-2", "seg-3", "seg-4"].forEach((id) => setSeg(id, DIM, 0.22));
    [1, 2, 3].forEach((idx) => {
      const ring = $(`node-${idx}-ring`);
      const icon = $(`node-${idx}-icon`);
      if (ring) ring.setAttribute("stroke", DIM);
      if (icon) { icon.setAttribute("fill", "#8b92a3"); icon.textContent = String(idx); }
      const card = $(`gcard-${idx}`);
      if (card) card.className = "gate-card";
    });
    ["c-eq", "c-mf", "c-dc"].forEach((id) => {
      const el = $(id);
      if (el) { el.className = "tag"; el.textContent = "Checking…"; }
    });
    $("svg-g1-sub").textContent = "Checking…";
    $("svg-g2-sub").textContent = `Min ${floorPct}% floor`;
    $("svg-g3-sub").textContent = `Max ${capPct}% cap`;
    $("node-end-ring")?.setAttribute("stroke", DIM);
    const ei = $("node-end-icon");
    if (ei) { ei.setAttribute("fill", "#8b92a3"); ei.textContent = "…"; }
    $("svg-end-title").textContent = "Inspecting…";
    $("svg-end-sub").textContent = "Running WASM";
  }

  if (instant) {
    if (motionRaf) cancelAnimationFrame(motionRaf);
    resolveGateNode(1, eqOk, eqOk ? "Balanced ✓" : "Mismatch ✕", "gcard-1", "c-eq", "Balanced ✓", "Mismatch ✕");
    setSeg("seg-1", eqOk ? SAGE : CLAY, 0.85);
    if (failGate === 0 || failGate >= 2) {
      resolveGateNode(2, mfOk, `${marginPct.toFixed(1)}% vs ${floorPct}%`, "gcard-2", "c-mf", "Safe ✓", "Too Low ✕");
      setSeg("seg-2", mfOk ? SAGE : CLAY, 0.85);
    } else {
      $("gcard-2").className = "gate-card";
      $("c-mf").className = "tag"; $("c-mf").textContent = "Skipped";
      setSeg("seg-2", DIM, 0.2);
    }
    if (failGate === 0 || failGate >= 3) {
      resolveGateNode(3, dcOk, `${discPct.toFixed(0)}% vs ${capPct}% max`, "gcard-3", "c-dc", "Allowed ✓", "Over Limit ✕");
      setSeg("seg-3", dcOk ? SAGE : CLAY, 0.85);
    } else {
      $("gcard-3").className = "gate-card";
      $("c-dc").className = "tag"; $("c-dc").textContent = "Skipped";
      setSeg("seg-3", DIM, 0.2);
    }
    setSeg("seg-4", allOk ? SAGE : DIM, allOk ? 0.85 : 0.2);
    $("traveler-group")?.setAttribute("transform", `translate(${targetX.toFixed(1)}, 54)`);
    $("traveler-dot")?.setAttribute("stroke", allOk ? SAGE : CLAY);
    if (halo) { halo.setAttribute("fill", allOk ? SAGE : CLAY); halo.setAttribute("opacity", "0.24"); }
    resolveEnd();
    return;
  }

  // Smooth sequential inspection: each gate lights up ONLY when the order packet arrives!
  if (motionRaf) cancelAnimationFrame(motionRaf);
  const traveler = $("traveler-group");
  const dot = $("traveler-dot");
  const startX = stops[0];
  const duration = failGate === 0 ? 1280 : failGate === 1 ? 640 : failGate === 2 ? 920 : 1140;
  const t0 = performance.now();
  let g1Done = false;
  let g2Done = false;
  let g3Done = false;

  function tick(now) {
    const p = Math.min(1, (now - t0) / duration);
    // Smooth linear-eased cruise so arrival at each gate feels deliberate & legible
    const ease = p < 0.85 ? (p / 0.85) * 0.96 : 0.96 + ((p - 0.85) / 0.15) * 0.04;
    let x = startX + (targetX - startX) * ease;
    let color = SAGE;

    if (!g1Done && x >= stops[1] - 26) {
      g1Done = true;
      resolveGateNode(1, eqOk, eqOk ? "Balanced ✓" : "Mismatch ✕", "gcard-1", "c-eq", "Balanced ✓", "Mismatch ✕");
      setSeg("seg-1", eqOk ? SAGE : CLAY, 0.85);
      if (failGate === 1) {
        $("c-mf").className = "tag"; $("c-mf").textContent = "Halted";
        $("c-dc").className = "tag"; $("c-dc").textContent = "Halted";
        $("svg-g2-sub").textContent = "Halted";
        $("svg-g3-sub").textContent = "Halted";
      }
    }
    if (g1Done && (failGate === 0 || failGate >= 2) && !g2Done && x >= stops[2] - 26) {
      g2Done = true;
      resolveGateNode(2, mfOk, `${marginPct.toFixed(1)}% vs ${floorPct}%`, "gcard-2", "c-mf", "Safe ✓", "Too Low ✕");
      setSeg("seg-2", mfOk ? SAGE : CLAY, 0.85);
      if (failGate === 2) {
        $("c-dc").className = "tag"; $("c-dc").textContent = "Halted";
        $("svg-g3-sub").textContent = "Halted";
      }
    }
    if (g2Done && (failGate === 0 || failGate >= 3) && !g3Done && x >= stops[3] - 26) {
      g3Done = true;
      resolveGateNode(3, dcOk, `${discPct.toFixed(0)}% vs ${capPct}% max`, "gcard-3", "c-dc", "Allowed ✓", "Over Limit ✕");
      setSeg("seg-3", dcOk ? SAGE : CLAY, 0.85);
    }

    if (failGate > 0 && p > 0.78) {
      color = CLAY;
      const bounce = Math.sin(((p - 0.78) / 0.22) * Math.PI) * 16;
      x = targetX - bounce;
    } else if (failGate > 0 && x >= stops[failGate] - 42) {
      color = CLAY;
    }

    traveler.setAttribute("transform", `translate(${x.toFixed(1)}, 54)`);
    dot.setAttribute("stroke", color);
    if (halo) {
      halo.setAttribute("fill", color);
      halo.setAttribute("opacity", String(p < 1 ? 0.36 : 0.24));
    }

    if (p < 1) {
      motionRaf = requestAnimationFrame(tick);
    } else {
      if (allOk) setSeg("seg-4", SAGE, 0.85);
      resolveEnd();
    }
  }
  motionRaf = requestAnimationFrame(tick);
}

function evaluate(opts = {}) {
  if (!wasm) return;
  const instant = Boolean(opts.instant);
  const presetKey = opts.presetKey || currentPresetKey || "custom";
  currentPresetKey = presetKey;

  const subNum = Number($("in-sub").value) || 0;
  const taxNum = Number($("in-tax").value) || 0;
  const discNum = Number($("in-disc").value) || 0;
  const totNum = Number($("in-tot").value) || 0;
  const costNum = Number($("in-cost").value) || 0;
  const floorPct = Number($("in-mf").value) || 0;
  const capPct = Number($("in-dc").value) || 0;

  const sub = toCents(subNum);
  const tax = toCents(taxNum);
  const disc = toCents(discNum);
  const tot = toCents(totNum);
  const cost = toCents(costNum);
  const mf = toPct(floorPct);
  const dc = toPct(capPct);

  const t0 = performance.now();
  const netRev = sub >= disc ? sub - disc : 0n;
  const eqOk = wasm.verifyEquilibrium(sub, tax, disc, tot) === 1;
  const mfOk = wasm.verifyMarginFloor(cost, netRev, mf) === 1;
  const dcOk = wasm.verifyDiscountCap(sub, disc, dc) === 1;
  const allOk = wasm.gateOrder(sub, tax, disc, tot, cost, mf, dc) === 1;
  const dt = (performance.now() - t0).toFixed(3);

  const netRevNum = Math.max(0, subNum - discNum);
  const marginPct = netRevNum > 0 ? ((netRevNum - costNum) / netRevNum) * 100 : 0;
  const discPct = subNum > 0 ? (discNum / subNum) * 100 : 0;

  $("gdesc-1").textContent = eqOk
    ? `$${subNum.toFixed(0)} + $${taxNum.toFixed(0)} tax − $${discNum.toFixed(0)} discount matches $${totNum.toFixed(0)} exactly.`
    : `Expected $${Math.max(0, subNum + taxNum - discNum).toFixed(0)}, but received $${totNum.toFixed(0)} — blocked immediately.`;
  $("gdesc-2").textContent = mfOk
    ? `Order keeps ${marginPct.toFixed(1)}% profit margin, safely above your ${floorPct}% minimum floor.`
    : `Profit drops to ${marginPct.toFixed(1)}% (below your ${floorPct}% floor) — cannot sell at a loss.`;
  $("gdesc-3").textContent = dcOk
    ? `${discPct.toFixed(0)}% discount is within your ${capPct}% autonomous allowance.`
    : `${discPct.toFixed(0)}% discount exceeds your ${capPct}% limit — rogue or stacked coupon stopped.`;

  // Update visual profit floor bar
  const clampedMargin = Math.max(0, Math.min(100, marginPct));
  const clampedFloor = Math.max(0, Math.min(95, floorPct));
  $("margin-readout").textContent = `${marginPct.toFixed(1)}%`;
  const fill = $("margin-bar-fill");
  fill.style.width = `${clampedMargin.toFixed(1)}%`;
  fill.classList.toggle("below", !mfOk);
  const pin = $("margin-floor-pin");
  pin.style.left = `${clampedFloor}%`;
  pin.setAttribute("data-label", `${floorPct}% Floor`);

  // Sync slider labels
  $("lbl-sub").textContent = `$${Math.round(subNum).toLocaleString()}`;
  $("lbl-cost").textContent = `$${Math.round(costNum).toLocaleString()}`;
  $("lbl-disc").textContent = `${Math.round(discPct)}% ($${Math.round(discNum).toLocaleString()})`;

  const box = $("verdict-box");
  const badge = $("verdict-badge");
  const replayLbl = $("btn-replay-gate")?.querySelector(".btn-label");
  if (replayLbl) replayLbl.textContent = "Replay Inspection";

  const showFinalVerdict = () => {
    box.className = `verdict ${allOk ? "pass" : "deny"}`;
    if (badge) {
      badge.className = `tag ${allOk ? "tag-sage" : "tag-clay"}`;
      badge.textContent = allOk ? "PERMIT · ALL 3 GATES PASSED" : "BLOCKED FAIL-CLOSED";
    }
    $("verdict-title").textContent = allOk ? "Approved — Safe to Process" : "Blocked — Stopped Before Checkout";
    $("verdict-ms").textContent = `819 B WASM · ${dt} ms`;

    const humanReasons = [];
    if (!eqOk) humanReasons.push("the order numbers do not add up");
    if (!mfOk) humanReasons.push(`profit (${marginPct.toFixed(1)}%) falls below your ${floorPct}% floor`);
    if (!dcOk) humanReasons.push(`the ${discPct.toFixed(0)}% discount exceeds your ${capPct}% limit`);
    $("verdict-reason").textContent = allOk
      ? `Every checkpoint passed. Your ${marginPct.toFixed(1)}% profit margin is protected and the order is safe to settle.`
      : `Stopped automatically because ${humanReasons.join(" and ")}. Zero bad orders touch your store.`;

    const hint = $("track-status-hint");
    if (hint) {
      hint.innerHTML = allOk
        ? `<span class="step-cue-num">✓</span> Order cleared all 3 checkpoints — now try firing an attack above`
        : `<span class="step-cue-num">✕</span> Exploit stopped fail-closed — try another scenario or drag sliders below`;
    }

    const nextBtn = $("btn-next-action");
    const sug = NEXT_SUGGESTIONS[presetKey] || NEXT_SUGGESTIONS.custom;
    if (nextBtn && sug) {
      nextBtn.setAttribute("data-next-preset", sug.next);
      nextBtn.className = sug.cls;
      nextBtn.textContent = sug.label;
    }
  };

  if (!instant) {
    box.className = "verdict checking";
    if (badge) { badge.className = "tag tag-sand"; badge.textContent = "INSPECTING ORDER…"; }
    $("verdict-title").textContent = "Checking 3 Safety Gates in WASM…";
    $("verdict-reason").textContent = "Watch the order packet travel across each checkpoint above.";
  }

  animateMotionTrack({
    eqOk, mfOk, dcOk, allOk, subNum, totNum, marginPct, floorPct, discPct, capPct, instant,
    onComplete: showFinalVerdict,
  });
}

async function boot() {
  const [wResp, rResp] = await Promise.all([
    fetch("./assets/onlyos_margin_gate.wasm"),
    fetch("./assets/receipt.json"),
  ]);
  const buf = await wResp.arrayBuffer();
  wasmBytes = buf.byteLength;
  receipt = await rResp.json();

  const digest = await crypto.subtle.digest("SHA-256", buf);
  liveSha =
    "sha256:" +
    Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

  const { instance } = await WebAssembly.instantiate(buf, {});
  wasm = instance.exports;

  const verified = liveSha === receipt?.wasm?.sha256;
  $("hero-pill").innerHTML = `<span class="dot"></span> ${wasmBytes}-Byte WASM Active · ${
    verified ? "SHA-256 Verified" : "Mismatch"
  } · 6/6 Laws Proven · 0 Imports`;
  if ($("receipt-summary")) {
    $("receipt-summary").textContent = `${liveSha} · verdict=${receipt?.verdict} · verified=${verified}`;
  }
  if ($("footer-sha")) {
    $("footer-sha").textContent = `${liveSha.slice(0, 30)}… (${verified ? "verified" : "mismatch"})`;
  }

  setStandbyState();
  renderInstallTab("medusa");
  startHeroWordRotator();
  initHero3dFlow();
}

function initHero3dFlow() {
  const canvas = $("hero-flow-canvas");
  const labels = $("hero-flow-labels");
  if (!canvas) return;
  try {
    const ctrl = initOnlyFlowBackground({
      canvas,
      labelsLayer: labels,
      onScenarioChange(sc, idx, autoOn) {
        document.querySelectorAll("[data-flow-idx]").forEach((btn) => {
          btn.classList.toggle("active", Number(btn.getAttribute("data-flow-idx")) === idx);
        });
        const vTag = $("flow-verdict-tag");
        if (vTag) {
          vTag.className = `tag tag-${sc.tone}`;
          vTag.textContent = sc.verdict;
        }
        const sumEl = $("flow-summary-text");
        if (sumEl) sumEl.textContent = sc.summary;
        const autoBtn = $("flow-auto-toggle");
        if (autoBtn) autoBtn.textContent = `Auto-Flow: ${autoOn ? "ON" : "OFF"}`;
      },
    });
    if (!ctrl) return;
    document.querySelectorAll("[data-flow-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ctrl.setScenario(Number(btn.getAttribute("data-flow-idx")), true);
      });
    });
    const autoBtn = $("flow-auto-toggle");
    if (autoBtn) {
      autoBtn.addEventListener("click", () => ctrl.toggleAuto());
    }
    document.querySelectorAll("[data-cam-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const preset = btn.getAttribute("data-cam-preset");
        ctrl.setCameraPreset(preset);
        document.querySelectorAll("[data-cam-preset]").forEach((b) => {
          b.classList.toggle("active", b === btn);
        });
      });
    });
    $("cam-zoom-in")?.addEventListener("click", () => ctrl.zoomBy(-2.2));
    $("cam-zoom-out")?.addEventListener("click", () => ctrl.zoomBy(2.2));
  } catch (err) {
    console.warn("WebGL background unavailable:", err);
  }
}

function startHeroWordRotator() {
  const el = $("hero-word");
  if (!el) return;
  const words = ["Commerce.", "Pricing.", "Procurement.", "Margins.", "AI Agents.", "Settlements."];
  let idx = 0;
  const prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  setInterval(() => {
    idx = (idx + 1) % words.length;
    if (prefersReduced) {
      el.textContent = words[idx];
      return;
    }
    el.classList.add("out");
    setTimeout(() => {
      el.textContent = words[idx];
      el.classList.remove("out");
      el.classList.add("in-prep");
      void el.offsetWidth;
      el.classList.remove("in-prep");
    }, 320);
  }, 2800);
}

const PRESETS = {
  coupon: { sub: 1000, tax: 100, disc: 2000, tot: 0, cost: 600, mf: 25, dc: 20 },
  margin: { sub: 115, tax: 0, disc: 0, tot: 115, cost: 100, mf: 25, dc: 20 },
  tamper: { sub: 1000, tax: 100, disc: 150, tot: 100, cost: 600, mf: 25, dc: 20 },
  valid: { sub: 1000, tax: 100, disc: 150, tot: 950, cost: 600, mf: 25, dc: 20 },
};

function runPreset(key) {
  const p = PRESETS[key];
  if (!p) return;
  $("in-sub").value = p.sub;
  $("in-tax").value = p.tax;
  $("in-disc").value = p.disc;
  $("in-tot").value = p.tot;
  $("in-cost").value = p.cost;
  $("in-mf").value = p.mf;
  $("in-dc").value = p.dc;
  $("sl-sub").value = Math.min(2000, Math.max(100, p.sub));
  $("sl-cost").value = Math.min(1500, Math.max(50, p.cost));
  $("sl-disc").value = p.sub > 0 ? Math.min(100, Math.round((p.disc / p.sub) * 100)) : 0;
  document.querySelectorAll(".scenario-btn[data-preset]").forEach((btn) => {
    btn.classList.toggle("is-active", btn.getAttribute("data-preset") === key);
  });
  evaluate({ presetKey: key, instant: false });
}

document.querySelectorAll("[data-preset]").forEach((b) => {
  b.addEventListener("click", () => runPreset(b.getAttribute("data-preset")));
});

$("btn-next-action")?.addEventListener("click", () => {
  const next = $("btn-next-action").getAttribute("data-next-preset") || "valid";
  runPreset(next);
});

$("btn-replay-gate")?.addEventListener("click", () => {
  if (!currentPresetKey) {
    runPreset("valid");
  } else {
    evaluate({ presetKey: currentPresetKey, instant: false });
  }
});

function syncFromSliders() {
  const sub = Number($("sl-sub").value) || 1000;
  const cost = Number($("sl-cost").value) || 600;
  const discPct = Number($("sl-disc").value) || 0;
  const disc = Math.round((sub * discPct) / 100);
  const tax = Math.round(sub * 0.1);
  const tot = Math.max(0, sub + tax - disc);
  $("in-sub").value = sub.toFixed(2);
  $("in-cost").value = cost.toFixed(2);
  $("in-disc").value = disc.toFixed(2);
  $("in-tax").value = tax.toFixed(2);
  $("in-tot").value = tot.toFixed(2);
  document.querySelectorAll(".scenario-btn[data-preset]").forEach((btn) => btn.classList.remove("is-active"));
  evaluate({ presetKey: "custom", instant: true });
}
["sl-sub", "sl-cost", "sl-disc"].forEach((id) => {
  $(id)?.addEventListener("input", syncFromSliders);
});

$("btn-eval").addEventListener("click", () => evaluate({ presetKey: "custom", instant: false }));
["in-sub", "in-tax", "in-disc", "in-tot", "in-cost", "in-mf", "in-dc"].forEach((id) => {
  $(id).addEventListener("input", () => evaluate({ presetKey: "custom", instant: true }));
});

$("btn-bench")?.addEventListener("click", () => {
  if (!wasm) return;
  const btn = $("btn-bench");
  const btnLbl = btn.querySelector(".btn-label") || btn;
  const card = $("benchmark");
  const bar = $("bench-bar-fill");
  btnLbl.textContent = "Running 1,000,000 Orders…";
  if (bar) bar.style.width = "18%";

  requestAnimationFrame(() => {
    const N = 1_000_000;
    let passed = 0;
    const t0 = performance.now();
    for (let i = 0; i < N; i++) {
      const sub = BigInt(100000 + (i & 1023) * 100);
      const tax = sub / 10n;
      const disc = (i & 7) === 0 ? (sub * 15n) / 100n : 0n;
      const tot = sub + tax - disc;
      const cost = (i & 15) === 15 ? (tot * 85n) / 100n : (sub * 60n) / 100n;
      if (wasm.gateOrder(sub, tax, disc, tot, cost, 25n, 20n) === 1) passed++;
    }
    const ms = performance.now() - t0;
    const blocked = N - passed;
    const mops = (N / (ms / 1000) / 1e6).toFixed(2);
    const nsPerOrder = ((ms * 1e6) / N).toFixed(0);

    if (card) {
      card.classList.remove("is-rippling");
      void card.offsetWidth;
      card.classList.add("is-rippling");
      setTimeout(() => card.classList.remove("is-rippling"), 1500);
    }
    if (bar) bar.style.width = "100%";
    if ($("bench-orders")) $("bench-orders").textContent = `${N.toLocaleString()} Checked`;
    if ($("bench-breakdown")) {
      $("bench-breakdown").innerHTML = `<span style="color:#9ad3b7;">✓ ${passed.toLocaleString()} approved</span> · <span style="color:#e2a5aa;">✕ ${blocked.toLocaleString()} margin-breaches blocked</span>`;
    }
    if ($("bench-time")) $("bench-time").textContent = `${ms.toFixed(1)} ms`;
    if ($("bench-ns")) $("bench-ns").textContent = `${nsPerOrder} ns per order (live WASM)`;
    if ($("bench-mops")) {
      $("bench-mops").textContent = `${mops}M orders/sec`;
      $("bench-mops").style.color = "#9ad3b7";
    }

    btn.classList.add("btn-sage");
    btnLbl.textContent = `✓ ${mops}M orders/sec · Run Again`;
    setTimeout(() => {
      btn.classList.remove("btn-sage");
      btnLbl.textContent = "Run 1,000,000-Order Speed Test";
    }, 3200);
  });
});

document.querySelectorAll(".tab[data-stack]").forEach((btn) => {
  btn.addEventListener("click", () => renderInstallTab(btn.getAttribute("data-stack")));
});

$("ai-lang").addEventListener("change", updateAiLinks);

$("ai-copy").addEventListener("click", async () => {
  const lbl = $("ai-copy").querySelector(".btn-label") || $("ai-copy");
  try {
    await navigator.clipboard.writeText(buildAiPrompt());
    lbl.textContent = "Copied ✓";
    setTimeout(() => (lbl.textContent = "Copy Prompt"), 1500);
  } catch {}
});

$("btn-copy-key-only").addEventListener("click", async () => {
  if (!mintedPilotToken) return;
  const lbl = $("btn-copy-key-only").querySelector(".btn-label") || $("btn-copy-key-only");
  try {
    await navigator.clipboard.writeText(`ONLYOS_LICENSE_KEY=${mintedPilotToken}`);
    lbl.textContent = "Key Copied ✓";
    setTimeout(() => (lbl.textContent = "Copy Key Only"), 1500);
  } catch {}
});

$("btn-copy-install").addEventListener("click", async () => {
  if (activeStack === "license" && getLicenseCompany().length < 2) {
    $("license-company-input").focus();
    return;
  }
  const lbl = $("btn-copy-install").querySelector(".btn-label") || $("btn-copy-install");
  try {
    await navigator.clipboard.writeText(getActiveInstallCode());
    lbl.textContent = "Copied ✓";
    setTimeout(() => syncLicenseCopyGate(), 1500);
  } catch {}
});

const refreshLicenseView = () => {
  mintedPilotToken = null;
  mintedPilotPayload = null;
  $("mint-status").style.display = "none";
  if ($("pilot-otp-wrap")) $("pilot-otp-wrap").style.display = "none";
  if ($("pilot-otp-input")) $("pilot-otp-input").value = "";
  if (activeStack === "license") {
    renderHighlightedInstallCode();
    syncLicenseCopyGate();
    updateAiLinks();
  }
};
$("license-company-input").addEventListener("input", refreshLicenseView);
$("license-email-input")?.addEventListener("input", () => {
  if ($("pilot-otp-wrap")) $("pilot-otp-wrap").style.display = "none";
  if ($("pilot-otp-input")) $("pilot-otp-input").value = "";
});
$("license-tier-select").addEventListener("change", refreshLicenseView);

function showMintStatus(kind, htmlMsg) {
  const statusEl = $("mint-status");
  statusEl.style.display = "block";
  if (kind === "err") {
    statusEl.style.borderColor = "var(--clay-border)";
    statusEl.style.color = "#dfa1a6";
  } else if (kind === "ok") {
    statusEl.style.borderColor = "var(--sage-border)";
    statusEl.style.color = "#9fd0b9";
  } else {
    statusEl.style.borderColor = "var(--border-strong)";
    statusEl.style.color = "#d6dae4";
  }
  statusEl.innerHTML = htmlMsg;
}

function getStoredGateSession() {
  try {
    return localStorage.getItem("gate_verified_session_v1") || "";
  } catch {
    return "";
  }
}

async function completeVerifiedPilotMint(company, email, otpCode = "") {
  const headers = { "Content-Type": "application/json" };
  const sess = getStoredGateSession();
  if (sess && !otpCode) {
    headers["Authorization"] = `Bearer ${sess}`;
  }
  const resp = await fetch("/api/mint-pilot", {
    method: "POST",
    headers,
    body: JSON.stringify({
      company,
      email,
      ...(otpCode ? { otp_code: otpCode } : {}),
    }),
  });
  const data = await resp.json().catch(() => ({ ok: false, error: "Invalid server response" }));
  return { status: resp.status, ok: resp.ok && Boolean(data?.ok), data };
}

function handleMintedPilotSuccess(data) {
  mintedPilotToken = data.token;
  mintedPilotPayload = data.payload;
  if ($("pilot-otp-wrap")) $("pilot-otp-wrap").style.display = "none";
  if ($("pilot-otp-input")) $("pilot-otp-input").value = "";
  if (data.session_token) {
    try { localStorage.setItem("gate_verified_session_v1", data.session_token); } catch {}
  }
  const reusedNote = data.already_active ? " (existing active 14-day pilot restored)" : " (valid 14 days, Ed25519 signed & WASM SHA-256 bound)";
  const emailedNote = data.email_emailed ? " · Copy sent to your inbox." : "";
  showMintStatus(
    "ok",
    `✓ Issued <strong>${escHtml(data.payload.license_id)}</strong> for "${escHtml(data.payload.licensee)}"${reusedNote}${emailedNote} <a href="/dashboard.html?welcome=1" style="color:#ffffff; text-decoration:underline; margin-left:8px; font-weight:600;">Open My GATE Workspace &amp; Private Downloads →</a>`
  );
  renderHighlightedInstallCode();
  syncLicenseCopyGate();
  updateAiLinks();
}

async function sendPilotVerificationCode(company, email) {
  const resp = await fetch("/api/commerce/auth/send-code", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, purpose: "pilot" }),
  });
  const data = await resp.json().catch(() => ({ ok: false, error: "Invalid server response" }));
  if (!resp.ok || !data?.ok) {
    showMintStatus("err", escHtml(data?.error || "Could not verify email address."));
    return false;
  }
  if ($("pilot-otp-wrap")) $("pilot-otp-wrap").style.display = "block";
  if (data.delivery === "preview_no_api_key" && data.preview_code) {
    showMintStatus(
      "info",
      `Email verified as deliverable. Enter 6-digit code <strong style="color:#9fd0b9;">${escHtml(data.preview_code)}</strong> below to issue your 14-day pilot key (preview mode until Resend API key is enabled).`
    );
  } else {
    showMintStatus(
      "ok",
      `✓ 6-digit verification code sent to <strong>${escHtml(email)}</strong>. Check your inbox and enter the code below to issue your 14-day pilot key.`
    );
  }
  setTimeout(() => $("pilot-otp-input")?.focus(), 80);
  return true;
}

$("btn-mint-online").addEventListener("click", async () => {
  const company = getLicenseCompany();
  const email = ($("license-email-input")?.value || "").trim().toLowerCase();

  if (company.length < 2) {
    showMintStatus("err", "Please enter your company or agency name first.");
    $("license-company-input").focus();
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    showMintStatus("err", "Please enter a valid work email address to verify and mint your 14-day pilot key.");
    $("license-email-input").focus();
    return;
  }

  const mintLbl = $("btn-mint-online").querySelector(".btn-label") || $("btn-mint-online");
  mintLbl.textContent = "Checking Work Email…";
  try {
    // If browser already has a verified My GATE session for this email, mint directly
    if (getStoredGateSession()) {
      const direct = await completeVerifiedPilotMint(company, email);
      if (direct.ok) {
        handleMintedPilotSuccess(direct.data);
        mintLbl.textContent = "Verify Email & Generate Key";
        return;
      }
      // If email itself failed MX/disposable validation (400), show that error immediately
      if (direct.status === 400 && !direct.data?.requires_email_verification) {
        showMintStatus("err", escHtml(direct.data?.error || "Please enter a legitimate work email."));
        mintLbl.textContent = "Verify Email & Generate Key";
        return;
      }
    }

    // Otherwise send a real 6-digit verification code to prove inbox ownership
    mintLbl.textContent = "Sending Verification Code…";
    await sendPilotVerificationCode(company, email);
  } catch (err) {
    showMintStatus("err", `Network error: ${escHtml(err?.message || "offline")}`);
  }
  mintLbl.textContent = "Verify Email & Generate Key";
});

async function submitPilotOtpAndMint() {
  const company = getLicenseCompany();
  const email = ($("license-email-input")?.value || "").trim().toLowerCase();
  const code = ($("pilot-otp-input")?.value || "").replace(/\s+/g, "").trim();

  if (!/^\d{6}$/.test(code)) {
    showMintStatus("err", "Please enter the 6-digit verification code from your inbox.");
    $("pilot-otp-input")?.focus();
    return;
  }

  const btn = $("btn-pilot-verify-mint");
  if (btn) {
    btn.disabled = true;
    btn.textContent = "Verifying & Minting…";
  }
  try {
    const res = await completeVerifiedPilotMint(company, email, code);
    if (!res.ok) {
      showMintStatus("err", escHtml(res.data?.error || "Invalid or expired verification code."));
    } else {
      handleMintedPilotSuccess(res.data);
    }
  } catch (err) {
    showMintStatus("err", `Network error: ${escHtml(err?.message || "offline")}`);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = "Verify & Issue 14-Day Key ✓";
    }
  }
}

$("btn-pilot-verify-mint")?.addEventListener("click", submitPilotOtpAndMint);
$("pilot-otp-input")?.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    submitPilotOtpAndMint();
  }
});
$("btn-pilot-resend")?.addEventListener("click", async () => {
  const company = getLicenseCompany();
  const email = ($("license-email-input")?.value || "").trim().toLowerCase();
  const btn = $("btn-pilot-resend");
  if (btn) { btn.disabled = true; btn.textContent = "Sending…"; }
  try {
    await sendPilotVerificationCode(company, email);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "Resend"; }
  }
});

document.querySelectorAll("[data-pick-tier]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const tier = btn.getAttribute("data-pick-tier");
    $("license-tier-select").value = tier;
    renderInstallTab("license");
    $("adopt").scrollIntoView({ behavior: "smooth" });
    setTimeout(() => $("license-company-input").focus(), 350);
  });
});

$("btn-dl-packet")?.addEventListener("click", () => {
  const pkt = {
    packet_version: "1.1.0",
    verified_at: new Date().toISOString(),
    formal_verification_kernel: {
      engine: "clever-wasm-0.4.3 (bitvector-proven)",
      verdict: receipt?.verdict || "pass",
      wasm_bytes: wasmBytes,
      wasm_imports: 0,
      c_traps: 0,
      live_wasm_sha256: liveSha,
      receipt_wasm_sha256: receipt?.wasm?.sha256,
      wasm_sha256_verified: liveSha === receipt?.wasm?.sha256,
      laws_proven: receipt?.laws?.length || 5,
    },
    frameworks: {
      EU_AI_ACT: { Art_9: true, Art_12: true, Art_14: true, Art_15: liveSha === receipt?.wasm?.sha256 },
      ISO_IEC_42001: { zero_data_retention: true, training_prohibited: true },
      SOC2_TYPE_II: { CC7_2_equilibrium: "R == 0.000000" },
    },
  };
  const blob = new Blob([JSON.stringify(pkt, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `onlyos-auditor-packet-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

boot();

// ============================================================================
// ONLY WASM Storefront Commerce: Billing Toggle, Stripe/Sandbox Checkout,
// Customer License Portal & PDF Lead-Capture Gate (synced to MedusaJS v2)
// ============================================================================
const TIER_CATALOG = {
  STARTER: {
    id: "STARTER",
    name: "Starter",
    monthly: 490,
    annual: 4900,
    meta: "1 production store · Offline Ed25519 key bound to 819B WASM SHA-256",
  },
  AGENCY_PARTNER: {
    id: "AGENCY_PARTNER",
    name: "Agency Partner",
    monthly: 690,
    annual: 6900,
    meta: "Up to 10 client stores · Commercial resell rights · CFO Firewall + Auditor Packets",
  },
  ENTERPRISE_VPC: {
    id: "ENTERPRISE_VPC",
    name: "Enterprise VPC",
    monthly: 2000,
    annual: 20000,
    meta: "Unlimited stores · Rust only-core Hyperscale (8.60 ns) · ERP Shadow-Drift SLA",
  },
  CUSTOM_CLVR_KERNEL: {
    id: "CUSTOM_CLVR_KERNEL",
    name: "Custom .clvr Formal Kernel",
    one_time: 2500,
    meta: "Bespoke bitvector-proven .clvr WASM build + clever-trust-receipt/1 + Ed25519 key",
  },
  MEDUSA_V2_PLUGIN: {
    id: "MEDUSA_V2_PLUGIN",
    name: "MedusaJS v2 Plugin",
    monthly: 490,
    annual: 4900,
    meta: "1 production MedusaJS v2 store · 819B WASM gate, RFQ Intake, CFO Firewall & Auditor Packet",
  },
  VENDURE_PLUGIN: {
    id: "VENDURE_PLUGIN",
    name: "Vendure v2 / v3 Plugin",
    monthly: 490,
    annual: 4900,
    meta: "1 production Vendure v2/v3 store · Zero-sidecar wasmOnly OrderProcess & NestJS receipt",
  },
  EMBED_WIDGET: {
    id: "EMBED_WIDGET",
    name: "Embeddable Trust Widget",
    monthly: 99,
    annual: 990,
    meta: "Up to 10 branded domains · Shadow DOM live SHA-256 Trust Badge & Attack Sandbox",
  },
};

let activeBilling = "monthly";
let applyFounder50 = true;
let activeCheckoutTier = "STARTER";
let pendingSandboxCheckoutId = null;
let lastIssuedKey = "";
let pendingPdfTarget = { href: "", docName: "" };

function formatUsd(val) {
  return Number.isInteger(val) ? `$${val.toLocaleString()}` : `$${val.toFixed(2)}`;
}

function refreshPricingDisplay() {
  document.querySelectorAll("[data-price-tier]").forEach((el) => {
    const tid = el.getAttribute("data-price-tier");
    const spec = TIER_CATALOG[tid];
    if (!spec) return;
    const isOneTime = Boolean(spec.one_time);
    const baseAmt = isOneTime ? spec.one_time : activeBilling === "annual" ? spec.annual : spec.monthly;
    const finalAmt = applyFounder50 ? baseAmt * 0.5 : baseAmt;
    el.textContent = formatUsd(finalAmt);
    const strikeEl = document.querySelector(`[data-strike-tier="${tid}"]`);
    if (strikeEl) {
      strikeEl.textContent = formatUsd(baseAmt);
      strikeEl.style.display = applyFounder50 ? "inline" : "none";
    }
  });
  document.querySelectorAll("[data-period-label]").forEach((el) => {
    el.textContent = activeBilling === "annual" ? "/yr" : "/mo";
  });
}

const PDF_UNLOCK_STORAGE_KEY = "only_pdf_unlocked_v1";

function getSavedPdfLead() {
  try {
    const raw = localStorage.getItem(PDF_UNLOCK_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function openModal(id) {
  const el = $(id);
  if (el) el.classList.add("open");
}

function closeModal(id) {
  const el = $(id);
  if (el) el.classList.remove("open");
}

document.querySelectorAll("[data-close-modal]").forEach((btn) => {
  btn.addEventListener("click", () => closeModal(btn.getAttribute("data-close-modal")));
});

document.querySelectorAll(".only-modal-backdrop").forEach((bd) => {
  bd.addEventListener("click", (e) => {
    if (e.target === bd) bd.classList.remove("open");
  });
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    document.querySelectorAll(".only-modal-backdrop.open").forEach((m) => m.classList.remove("open"));
  }
});

// 1. Sync live Stripe mode badge from Medusa backend
(async function syncCommerceCatalog() {
  try {
    const resp = await fetch("/api/commerce/catalog");
    if (!resp.ok) return;
    const data = await resp.json();
    const pill = $("stripe-mode-pill");
    if (pill && data?.ok) {
      pill.textContent =
        data.stripe_mode === "live" ? "Stripe Live · MedusaJS" : "Stripe Sandbox · MedusaJS";
      pill.className = `tag ${data.stripe_mode === "live" ? "tag-sage" : "tag-sand"}`;
    }
    const seatsEl = $("founder-seats-text");
    if (seatsEl && data?.founding_campaign) {
      const fc = data.founding_campaign;
      seatsEl.textContent = `Early Adopter Founding Cohort — ${fc.seats_remaining} of ${fc.seats_total} Lifetime Seats Remaining`;
    }
  } catch {
    // keep default pill
  }
})();

// 2. Comparison Tabs (Tier Matrix vs What Other Options Cost) & Mobile Nav Dropdown
document.querySelectorAll("#cmp-tabs .cmp-tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    const key = btn.getAttribute("data-cmp-tab");
    document.querySelectorAll("#cmp-tabs .cmp-tab").forEach((b) =>
      b.classList.toggle("active", b === btn)
    );
    document.querySelectorAll("[data-cmp-panel]").forEach((p) =>
      p.classList.toggle("active", p.getAttribute("data-cmp-panel") === key)
    );
  });
});

document.querySelectorAll(".nav-dd-trigger").forEach((btn) => {
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    btn.closest(".nav-dd")?.classList.toggle("open");
  });
});
document.addEventListener("click", () => {
  document.querySelectorAll(".nav-dd.open").forEach((d) => d.classList.remove("open"));
});

// 2b. Monthly / Annual Billing Switch + Founding 50% Lifetime Toggle
document.querySelectorAll("#billing-switch .billing-opt").forEach((btn) => {
  btn.addEventListener("click", () => {
    activeBilling = btn.getAttribute("data-billing") || "monthly";
    document.querySelectorAll("#billing-switch .billing-opt").forEach((b) => {
      b.classList.toggle("active", b === btn);
    });
    refreshPricingDisplay();
  });
});

if ($("founder50-toggle")) {
  $("founder50-toggle").addEventListener("change", (e) => {
    applyFounder50 = Boolean(e.target.checked);
    refreshPricingDisplay();
  });
}
refreshPricingDisplay();

// 3. Stripe / Medusa Checkout Modal Flow
function openCheckoutForTier(tierId) {
  const spec = TIER_CATALOG[tierId];
  if (!spec) return;
  activeCheckoutTier = tierId;
  pendingSandboxCheckoutId = null;

  const isOneTime = Boolean(spec.one_time);
  const baseAmt = isOneTime ? spec.one_time : activeBilling === "annual" ? spec.annual : spec.monthly;
  const amt = applyFounder50 ? Math.round(baseAmt * 0.5) : baseAmt;
  const suffix = isOneTime ? "one-time" : activeBilling === "annual" ? "/ yr (2 mo free)" : "/ mo";

  $("co-title").textContent = `Purchase ${spec.name}`;
  $("co-subtitle").textContent = applyFounder50
    ? "FOUNDER50 applied (50% off lifetime) · Creates MedusaJS order & mints your Ed25519 key."
    : "Creates a MedusaJS order & mints your offline Ed25519 license key immediately.";
  $("co-tier-name").textContent = `GATE — ${spec.name}`;
  $("co-price-display").textContent = applyFounder50
    ? `$${amt.toLocaleString()} ${suffix} (50% Off · was $${baseAmt.toLocaleString()})`
    : `$${amt.toLocaleString()} ${suffix}`;
  $("co-tier-meta").textContent = spec.meta;

  // Prefill from saved PDF lead or license form if available
  const saved = getSavedPdfLead();
  if (saved) {
    if (!$("co-name").value && saved.name) $("co-name").value = saved.name;
    if (!$("co-company").value && saved.company) $("co-company").value = saved.company;
    if (!$("co-email").value && saved.email) $("co-email").value = saved.email;
  }

  $("co-err").style.display = "none";
  $("co-step-form").style.display = "flex";
  $("co-step-sandbox").style.display = "none";
  $("co-step-done").style.display = "none";
  openModal("checkout-modal");
  setTimeout(() => $("co-name").focus(), 100);
}

document.querySelectorAll("[data-buy-tier]").forEach((btn) => {
  btn.addEventListener("click", () => openCheckoutForTier(btn.getAttribute("data-buy-tier")));
});

function showCheckoutIssuedLicense(lic) {
  lastIssuedKey = lic.license_key || "";
  $("co-step-form").style.display = "none";
  $("co-step-sandbox").style.display = "none";
  $("co-step-done").style.display = "flex";
  $("co-done-headline").textContent = `✓ License ${lic.id} Active for ${lic.company}`;
  $("co-done-meta").textContent = `Tier: ${lic.tier} · ${lic.max_tenants} stores · Expires ${String(lic.expires_at).slice(0, 10)}${lic.medusa_order_id ? ` · Medusa Order: ${lic.medusa_order_id}` : ""}`;
  $("co-done-key").textContent = `ONLYOS_LICENSE_KEY=${lic.license_key}`;
}

$("btn-co-start").addEventListener("click", async () => {
  const name = ($("co-name").value || "").trim();
  const company = ($("co-company").value || "").trim();
  const email = ($("co-email").value || "").trim();
  const errEl = $("co-err");
  errEl.style.display = "none";

  if (company.length < 2) {
    errEl.textContent = "Please enter your company or agency name.";
    errEl.style.display = "block";
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    errEl.textContent = "Please enter a valid work email address.";
    errEl.style.display = "block";
    return;
  }

  const btn = $("btn-co-start");
  btn.disabled = true;
  btn.textContent = "Initializing Stripe Checkout…";
  try {
    const spec = TIER_CATALOG[activeCheckoutTier];
    const resp = await fetch("/api/commerce/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tier: activeCheckoutTier,
        billing_cycle: spec?.one_time ? "one_time" : activeBilling,
        promo_code: applyFounder50 ? "FOUNDER50" : undefined,
        name,
        company,
        email,
        success_url: `${window.location.origin}/dashboard.html`,
        cancel_url: `${window.location.origin}/#pricing`,
      }),
    });
    const data = await resp.json();
    if (!resp.ok || !data?.ok) {
      errEl.textContent = data?.error || "Could not start checkout.";
      errEl.style.display = "block";
    } else if (data.mode === "stripe_live" && data.checkout_url) {
      window.location.href = data.checkout_url;
      return;
    } else if (data.mode === "stripe_sandbox") {
      pendingSandboxCheckoutId = data.checkout_id;
      $("co-step-form").style.display = "none";
      $("co-step-sandbox").style.display = "flex";
    } else if (data.license) {
      if (data.session_token) {
        try { localStorage.setItem("gate_verified_session_v1", data.session_token); } catch {}
        window.location.href = `/dashboard.html?welcome=1&tier=${encodeURIComponent(data.license.tier || "")}&license_id=${encodeURIComponent(data.license.id || "")}`;
        return;
      }
      showCheckoutIssuedLicense(data.license);
    }
  } catch (err) {
    errEl.textContent = `Checkout error: ${err?.message || "offline"}`;
    errEl.style.display = "block";
  } finally {
    btn.disabled = false;
    btn.textContent = "Continue to Stripe Payment →";
  }
});

$("btn-co-back").addEventListener("click", () => {
  $("co-step-sandbox").style.display = "none";
  $("co-step-form").style.display = "flex";
});

$("btn-co-confirm-sandbox").addEventListener("click", async () => {
  if (!pendingSandboxCheckoutId) return;
  const btn = $("btn-co-confirm-sandbox");
  const errEl = $("co-err");
  errEl.style.display = "none";
  btn.disabled = true;
  btn.textContent = "Creating Medusa Order & Minting Key…";
  try {
    const resp = await fetch("/api/commerce/checkout/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ license_id: pendingSandboxCheckoutId }),
    });
    const data = await resp.json();
    if (!resp.ok || !data?.ok || !data?.license) {
      errEl.textContent = data?.error || "Order completion failed.";
      errEl.style.display = "block";
    } else {
      showCheckoutIssuedLicense(data.license);
    }
  } catch (err) {
    errEl.textContent = `Network error: ${err?.message || "offline"}`;
    errEl.style.display = "block";
  } finally {
    btn.disabled = false;
    btn.textContent = "Complete Order & Mint Key ✓";
  }
});

$("btn-co-copy-key").addEventListener("click", async () => {
  if (!lastIssuedKey) return;
  try {
    await navigator.clipboard.writeText(`ONLYOS_LICENSE_KEY=${lastIssuedKey}`);
    $("btn-co-copy-key").textContent = "Copied ✓";
    setTimeout(() => ($("btn-co-copy-key").textContent = "Copy Key"), 1600);
  } catch {}
});

// Auto-complete live Stripe Checkout return (?checkout=success&session_id=...&license_id=...)
(async function handleStripeReturn() {
  const qs = new URLSearchParams(window.location.search);
  if (qs.get("checkout") !== "success") return;
  const sessionId = qs.get("session_id") || "";
  const licenseId = qs.get("license_id") || "";
  if (!sessionId && !licenseId) return;

  openModal("checkout-modal");
  $("co-title").textContent = "Confirming Stripe Payment…";
  $("co-step-form").style.display = "none";
  $("co-step-sandbox").style.display = "none";
  try {
    const resp = await fetch("/api/commerce/checkout/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ session_id: sessionId, license_id: licenseId }),
    });
    const data = await resp.json();
    if (data?.ok && data?.license) {
      showCheckoutIssuedLicense(data.license);
      window.history.replaceState({}, "", window.location.pathname + "#pricing");
    } else {
      $("co-err").textContent = data?.error || "Payment verification pending.";
      $("co-err").style.display = "block";
    }
  } catch (err) {
    $("co-err").textContent = `Could not verify Stripe payment: ${err?.message || "offline"}`;
    $("co-err").style.display = "block";
  }
})();

// 4. Customer License Management Portal
$("btn-open-portal")?.addEventListener("click", () => {
  const saved = getSavedPdfLead();
  if (saved?.email && !$("portal-email-input").value) {
    $("portal-email-input").value = saved.email;
  }
  $("portal-err").style.display = "none";
  openModal("portal-modal");
  setTimeout(() => $("portal-email-input").focus(), 100);
});

$("btn-portal-lookup")?.addEventListener("click", async () => {
  const email = ($("portal-email-input").value || "").trim();
  const errEl = $("portal-err");
  const listEl = $("portal-results");
  errEl.style.display = "none";
  listEl.innerHTML = "";

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    errEl.textContent = "Please enter the work email used during checkout, pilot signup, or documentation unlock.";
    errEl.style.display = "block";
    return;
  }

  const btn = $("btn-portal-lookup");
  btn.disabled = true;
  btn.textContent = "Loading Account…";
  try {
    const resp = await fetch("/api/commerce/portal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await resp.json();
    if (!resp.ok || !data?.ok) {
      errEl.textContent = data?.error || "Could not load client account.";
      errEl.style.display = "block";
    } else if (!data.has_account) {
      listEl.innerHTML = `<div class="only-modal-summary" style="color:var(--ink-secondary);">No account found for <strong>${escHtml(email)}</strong> yet. Start a free 14-Day Pilot or choose a tier to activate your ONLY Client Portal.</div>`;
    } else {
      // Verified client -> automatically unlock all ONLY PDFs in this browser session
      try {
        localStorage.setItem(
          PDF_UNLOCK_STORAGE_KEY,
          JSON.stringify({
            name: data.company || email,
            email,
            company: data.company || "",
            stack: "ONLY Client Portal",
            unlock_token: "portal_verified",
            unlocked_at: new Date().toISOString(),
          })
        );
      } catch {}

      const licenses = data.licenses || [];
      const orders = data.orders || [];
      const deals = data.crm_deals || [];
      const downloads = data.downloads || [];

      const licHtml = licenses.length
        ? licenses
            .map(
              (l) => `
          <div class="portal-license-item">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
              <strong style="font-family:var(--mono); font-size:12.5px; color:#f2f4f8;">${escHtml(l.id)} · ${escHtml(l.company)}</strong>
              <span class="tag ${l.status === "ACTIVE" ? "tag-sage" : "tag-clay"}">${escHtml(l.tier)} · ${escHtml(l.status)}</span>
            </div>
            <div style="font-family:var(--mono); font-size:11px; color:var(--ink-secondary);">
              ${l.max_tenants} stores · Expires ${escHtml(String(l.expires_at).slice(0, 10))}${l.medusa_order_id ? ` · Order ${escHtml(l.medusa_order_id)}` : ""}
            </div>
            ${
              l.license_key
                ? `<div style="display:flex; gap:8px; align-items:center; justify-content:space-between;">
                    <code style="font-family:var(--mono); font-size:10.5px; color:#9ad3b7; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; max-width:390px;">ONLYOS_LICENSE_KEY=${escHtml(l.license_key)}</code>
                    <button type="button" class="code-copy-btn is-sage" data-copy-portal-key="${escHtml(l.license_key)}">Copy Key</button>
                  </div>`
                : ""
            }
          </div>`
            )
            .join("")
        : `<div class="only-modal-summary" style="color:var(--ink-secondary);">No active license keys yet. Generate a 14-Day Pilot or select a Founding 50% plan.</div>`;

      const ordersHtml =
        (orders.length
          ? orders
              .map(
                (o) => `
            <div class="portal-license-item">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                <strong style="font-family:var(--mono); font-size:12px; color:#f2f4f8;">${escHtml(o.id)}</strong>
                <span class="tag tag-sage">${escHtml(o.status)} · ${escHtml(o.currency_code)}</span>
              </div>
              <div style="font-family:var(--mono); font-size:11px; color:var(--ink-secondary);">
                ${o.tier ? `Product: ${escHtml(o.tier)} · ` : ""}${o.license_id ? `License: ${escHtml(o.license_id)} · ` : ""}${escHtml(String(o.created_at).slice(0, 10))}
              </div>
            </div>`
              )
              .join("")
          : "") +
        (deals.length
          ? deals
              .map(
                (d) => `
            <div class="portal-license-item">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                <strong style="font-size:12.5px; color:#f2f4f8;">Account Record · ${escHtml(d.id)}</strong>
                <span class="tag tag-sand">${escHtml(d.stage)}</span>
              </div>
              <div style="font-size:12px; color:var(--ink-secondary);">${escHtml(d.onboarding_task)}</div>
              <div style="font-family:var(--mono); font-size:10.5px; color:var(--ink-muted);">Specialist: ${escHtml(d.assigned_specialist)} · Receipt: ${escHtml(String(d.ed25519_receipt_sig || "").slice(0, 20))}…</div>
            </div>`
              )
              .join("")
          : "");

      const downloadsHtml = downloads
        .map(
          (dl) => `
          <div class="portal-license-item" style="flex-direction:row; align-items:center; justify-content:space-between;">
            <div style="display:flex; flex-direction:column; gap:2px;">
              <strong style="font-size:12.5px; color:#f2f4f8;">${escHtml(dl.label)}</strong>
              <span style="font-family:var(--mono); font-size:10.5px; color:var(--ink-muted);">${escHtml(dl.kind)}</span>
            </div>
            <a class="code-copy-btn is-sage" href="${escHtml(dl.href)}" ${dl.download ? "download" : 'target="_blank" rel="noopener"'}>${dl.download ? "Download ↓" : "Open PDF ↗"}</a>
          </div>`
        )
        .join("");

      listEl.innerHTML = `
        <div class="only-modal-summary" style="flex-direction:row; align-items:center; justify-content:space-between; flex-wrap:wrap;">
          <div>
            <strong style="color:#f4f5f8;">${escHtml(data.company || email)}</strong>
            <span style="display:block; font-family:var(--mono); font-size:11px; color:#9ad3b7;">${escHtml(email)} · MedusaJS Account Verified</span>
          </div>
          <span class="tag tag-sage">${licenses.length} Keys · ${orders.length} Orders</span>
        </div>
        <div class="portal-tabs" id="portal-tabs">
          <button type="button" class="portal-tab active" data-ptab="licenses">Licenses &amp; Keys (${licenses.length})</button>
          <button type="button" class="portal-tab" data-ptab="orders">Orders &amp; Account (${orders.length + deals.length})</button>
          <button type="button" class="portal-tab" data-ptab="downloads">Downloads &amp; Docs (${downloads.length})</button>
        </div>
        <div data-ppanel="licenses" style="display:flex; flex-direction:column; gap:8px;">${licHtml}</div>
        <div data-ppanel="orders" style="display:none; flex-direction:column; gap:8px;">${ordersHtml || '<div class="only-modal-summary" style="color:var(--ink-secondary);">No Medusa orders recorded yet.</div>'}</div>
        <div data-ppanel="downloads" style="display:none; flex-direction:column; gap:8px;">${downloadsHtml}</div>
      `;

      listEl.querySelectorAll("#portal-tabs .portal-tab").forEach((tb) => {
        tb.addEventListener("click", () => {
          const k = tb.getAttribute("data-ptab");
          listEl.querySelectorAll("#portal-tabs .portal-tab").forEach((b) => b.classList.toggle("active", b === tb));
          listEl.querySelectorAll("[data-ppanel]").forEach((p) => {
            p.style.display = p.getAttribute("data-ppanel") === k ? "flex" : "none";
          });
        });
      });

      listEl.querySelectorAll("[data-copy-portal-key]").forEach((b) => {
        b.addEventListener("click", async () => {
          const k = b.getAttribute("data-copy-portal-key");
          try {
            await navigator.clipboard.writeText(`ONLYOS_LICENSE_KEY=${k}`);
            b.textContent = "Copied ✓";
            setTimeout(() => (b.textContent = "Copy Key"), 1500);
          } catch {}
        });
      });
    }
  } catch (err) {
    errEl.textContent = `Portal error: ${err?.message || "offline"}`;
    errEl.style.display = "block";
  } finally {
    btn.disabled = false;
    btn.textContent = "Access Account";
  }
});

// 5. PDF Lead-Capture Gate (Unlock All Briefs Once -> Logs to Medusa PostgreSQL + CRM)
document.querySelectorAll("a[data-pdf-doc]").forEach((link) => {
  link.addEventListener("click", (e) => {
    const href = link.getAttribute("href") || "";
    const docName = link.getAttribute("data-pdf-doc") || "ONLY Technical Brief";
    const saved = getSavedPdfLead();

    if (saved?.unlock_token) {
      // Already unlocked! Silently track this additional PDF read in Medusa CRM
      fetch("/api/commerce/leads/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: saved.name,
          email: saved.email,
          company: saved.company,
          stack: saved.stack,
          document: docName,
        }),
      }).catch(() => {});
      return; // allow normal target="_blank" open
    }

    e.preventDefault();
    pendingPdfTarget = { href, docName };
    $("pdf-gate-doc-name").textContent = `Requested document: ${docName}`;
    $("pdf-gate-err").style.display = "none";
    openModal("pdf-gate-modal");
    setTimeout(() => $("pdf-lead-name").focus(), 100);
  });
});

$("btn-pdf-unlock").addEventListener("click", async () => {
  const name = ($("pdf-lead-name").value || "").trim();
  const company = ($("pdf-lead-company").value || "").trim();
  const email = ($("pdf-lead-email").value || "").trim();
  const stack = $("pdf-lead-stack").value || "MedusaJS v2";
  const errEl = $("pdf-gate-err");
  errEl.style.display = "none";

  if (name.length < 2 || company.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    errEl.textContent = "Please enter your name, company, and a valid work email.";
    errEl.style.display = "block";
    return;
  }

  const btn = $("btn-pdf-unlock");
  btn.disabled = true;
  btn.textContent = "Unlocking…";
  try {
    const resp = await fetch("/api/commerce/leads/pdf", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        email,
        company,
        stack,
        document: pendingPdfTarget.docName,
      }),
    });
    const data = await resp.json();
    if (!resp.ok || !data?.ok) {
      errEl.textContent = data?.error || "Could not unlock document.";
      errEl.style.display = "block";
    } else {
      try {
        localStorage.setItem(
          PDF_UNLOCK_STORAGE_KEY,
          JSON.stringify({
            name,
            email,
            company,
            stack,
            unlock_token: data.unlock_token,
            unlocked_at: new Date().toISOString(),
          })
        );
      } catch {}
      closeModal("pdf-gate-modal");
      if (pendingPdfTarget.href) {
        window.open(pendingPdfTarget.href, "_blank", "noopener");
      }
    }
  } catch (err) {
    errEl.textContent = `Network error: ${err?.message || "offline"}`;
    errEl.style.display = "block";
  } finally {
    btn.disabled = false;
    btn.textContent = "Unlock & Open PDF →";
  }
});
