import "./site-nav.js";

/**
 * Unified Server-Backed 6-Digit Resend OTP PDF Gate (Option A: ALL /docs/*.pdf)
 * - Checks real server HttpOnly cookie via GET /api/pdf-auth-status
 * - Intercepts ALL clicks on /docs/*.pdf links across every page
 * - Auto-opens when redirected by server.mjs (?unlock=<filename>.pdf)
 * - Enforces real work email + 6-digit Resend OTP before opening any PDF
 */

const DOC_TITLES = {
  "ONLY-Medusa-ProgressEntity-PCHI-Report.pdf": "MedusaJS v2 + GATE + ProgressEntity (PCHI) Report",
  "ONLY-CFO-CISO-Executive-One-Pager.pdf": "1-Page Executive Decision Brief (CFO / CISO / Legal)",
  "ONLYOS-Enterprise-B2B-Capabilities-Brief.pdf": "GATE Enterprise Platform Architecture (5-Page Dossier)",
  "ONLYOS-Formal-Verification-WASM-Kernel-Brief.pdf": "819-Byte WASM Formal Verification Whitepaper",
  "ONLY-Custom-Conditions-WASM-Guide.pdf": "Custom Conditions & WASM Rules Engineering Guide",
};

let initialized = false;
let serverUnlocked = false;
let verifiedEmail = "";
let pendingTarget = null;

function resolvePdfHref(rawHref) {
  try {
    const u = new URL(rawHref, window.location.origin);
    if (u.pathname.startsWith("/docs/") && u.pathname.toLowerCase().endsWith(".pdf")) {
      return u.pathname;
    }
  } catch {}
  return null;
}

function getDocLabel(pathname, attrTitle) {
  if (attrTitle) return attrTitle;
  const file = pathname.split("/").pop() || "";
  return DOC_TITLES[file] || file || "ONLY Technical Report";
}

function injectModal() {
  if (document.getElementById("only-otp-pdf-modal")) return;
  const wrap = document.createElement("div");
  wrap.id = "only-otp-pdf-modal";
  wrap.className = "only-modal-backdrop";
  wrap.setAttribute("role", "dialog");
  wrap.setAttribute("aria-modal", "true");
  wrap.setAttribute("aria-labelledby", "only-otp-pdf-title");
  wrap.innerHTML = `
    <div class="only-modal" style="max-width:480px;">
      <div class="only-modal-head">
        <div style="display:flex; flex-direction:column; gap:4px;">
          <span class="tag tag-sage" style="width:fit-content;">Verified Inbox Required · Unlocks All 5 ONLY PDFs</span>
          <h3 id="only-otp-pdf-title" style="font-size:18px; font-weight:600; color:#f4f5f8; margin:0;">Verify Work Email to Open PDF</h3>
          <p id="only-otp-pdf-doc" style="font-size:12.5px; color:var(--ink-secondary); margin:0;"></p>
        </div>
        <button type="button" class="only-modal-close" id="only-otp-pdf-close" aria-label="Close">✕</button>
      </div>

      <div id="only-otp-step-1" style="display:grid; gap:11px;">
        <div class="grid-2" style="gap:10px;">
          <div class="field">
            <label for="only-otp-name">Full Name</label>
            <input id="only-otp-name" type="text" placeholder="Jane Doe" autocomplete="name" />
          </div>
          <div class="field">
            <label for="only-otp-company">Company / Agency</label>
            <input id="only-otp-company" type="text" placeholder="Acme B2B" autocomplete="organization" />
          </div>
        </div>
        <div class="field">
          <label for="only-otp-email">Legitimate Work Email (6-digit code sent via Resend)</label>
          <input id="only-otp-email" type="email" placeholder="jane@company.com" autocomplete="email" />
        </div>
        <div class="field">
          <label for="only-otp-stack">Primary Stack</label>
          <select id="only-otp-stack">
            <option value="MedusaJS v2">MedusaJS v2</option>
            <option value="Vendure v2 / v3">Vendure v2 / v3</option>
            <option value="Custom Node / TypeScript / Rust">Custom Node / TypeScript / Rust</option>
            <option value="SAP / NetSuite / Odoo ERP">SAP / NetSuite / Odoo ERP</option>
            <option value="Enterprise / Executive Evaluation">Enterprise / Executive Evaluation</option>
          </select>
        </div>
        <button type="button" id="only-otp-send-btn" class="btn btn-primary" style="width:100%;">
          Send 6-Digit Verification Code →
        </button>
      </div>

      <div id="only-otp-step-2" style="display:none; gap:11px; margin-top:4px;">
        <div style="padding:10px 12px; border-radius:8px; border:1px solid rgba(103,169,140,0.38); background:rgba(103,169,140,0.08); font-size:12.5px; color:#c8e8d8;">
          6-digit verification code sent to <strong id="only-otp-sent-to"></strong>. Enter it below to unlock all 5 ONLY PDF reports for 30 days.
        </div>
        <div class="field">
          <label for="only-otp-code">6-Digit Code</label>
          <input id="only-otp-code" type="text" inputmode="numeric" maxlength="7" placeholder="123456" style="font-family:var(--mono); font-size:18px; letter-spacing:0.24em; text-align:center;" />
        </div>
        <div style="display:flex; gap:8px;">
          <button type="button" id="only-otp-verify-btn" class="btn btn-sage" style="flex:1;">
            Verify Code &amp; Open PDF ✓
          </button>
          <button type="button" id="only-otp-back-btn" class="btn btn-sm">Change Email</button>
        </div>
      </div>

      <div id="only-otp-err" class="only-modal-err" style="display:none; margin-top:10px;"></div>

      <div style="margin-top:12px; padding-top:10px; border-top:1px solid var(--border); display:flex; justify-content:space-between; align-items:center; gap:8px; font-size:11.5px; color:var(--ink-muted);">
        <span>Already signed into My GATE?</span>
        <a href="/dashboard.html" style="color:#9ad3b7; text-decoration:underline;">Sign in once for all PDFs &amp; keys →</a>
      </div>
    </div>
  `;
  document.body.appendChild(wrap);

  const modal = wrap;
  const closeBtn = document.getElementById("only-otp-pdf-close");
  const step1 = document.getElementById("only-otp-step-1");
  const step2 = document.getElementById("only-otp-step-2");
  const sendBtn = document.getElementById("only-otp-send-btn");
  const verifyBtn = document.getElementById("only-otp-verify-btn");
  const backBtn = document.getElementById("only-otp-back-btn");
  const errEl = document.getElementById("only-otp-err");

  function showErr(msg) {
    errEl.textContent = msg;
    errEl.style.display = msg ? "block" : "none";
  }

  function closeModal() {
    modal.classList.remove("open");
    showErr("");
  }

  closeBtn.addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });

  backBtn.addEventListener("click", () => {
    step2.style.display = "none";
    step1.style.display = "grid";
    showErr("");
  });

  sendBtn.addEventListener("click", async () => {
    const name = document.getElementById("only-otp-name").value.trim();
    const company = document.getElementById("only-otp-company").value.trim();
    const email = document.getElementById("only-otp-email").value.trim().toLowerCase();
    showErr("");
    if (name.length < 2 || company.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      showErr("Please enter your full name, company/agency, and a legitimate work email.");
      return;
    }

    sendBtn.disabled = true;
    sendBtn.textContent = "Verifying domain & sending code…";
    try {
      const resp = await fetch("/api/commerce/auth/send-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name, company }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data?.ok) {
        showErr(data?.error || "Could not send verification code. Please use a legitimate work email.");
        return;
      }
      document.getElementById("only-otp-sent-to").textContent = email;
      step1.style.display = "none";
      step2.style.display = "grid";
      const codeInput = document.getElementById("only-otp-code");
      codeInput.value = "";
      codeInput.focus();
    } catch {
      showErr("Could not reach ONLY verification service. Please try again.");
    } finally {
      sendBtn.disabled = false;
      sendBtn.textContent = "Send 6-Digit Verification Code →";
    }
  });

  verifyBtn.addEventListener("click", async () => {
    const name = document.getElementById("only-otp-name").value.trim();
    const company = document.getElementById("only-otp-company").value.trim();
    const email = document.getElementById("only-otp-email").value.trim().toLowerCase();
    const stack = document.getElementById("only-otp-stack").value || "MedusaJS v2";
    const otp_code = document.getElementById("only-otp-code").value.replace(/\s+/g, "").trim();
    showErr("");

    if (otp_code.length < 6) {
      showErr("Please enter the 6-digit verification code sent to your inbox.");
      return;
    }

    verifyBtn.disabled = true;
    verifyBtn.textContent = "Verifying code…";
    try {
      const resp = await fetch("/api/commerce/leads/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          company,
          email,
          stack,
          otp_code,
          document: pendingTarget?.docName || "ONLY Technical Report",
          source: window.location.pathname || "gate-storefront",
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data?.ok) {
        showErr(data?.error || "Invalid or expired 6-digit code. Please check your inbox or try again.");
        return;
      }

      serverUnlocked = true;
      verifiedEmail = email;
      if (data.session_token) {
        try {
          localStorage.setItem("onlyos_gate_session", data.session_token);
          localStorage.setItem("onlyos_gate_email", email);
        } catch {}
      }

      const targetHref = pendingTarget?.href;
      closeModal();
      if (targetHref) {
        // Clean ?unlock=... from URL if redirected here
        if (new URLSearchParams(window.location.search).has("unlock")) {
          window.history.replaceState({}, "", window.location.pathname + "?tab=whitepapers");
        }
        window.open(targetHref, "_blank", "noopener") || (window.location.href = targetHref);
      }
    } catch {
      showErr("Network error verifying code. Please try again.");
    } finally {
      verifyBtn.disabled = false;
      verifyBtn.textContent = "Verify Code & Open PDF ✓";
    }
  });
}

function openOtpGate(href, docName) {
  // Close mobile nav drawer cleanly if open underneath the modal
  const drawer = document.getElementById("only-mobile-drawer");
  const burger = document.getElementById("only-mobile-burger");
  if (drawer?.classList.contains("open")) {
    drawer.classList.remove("open");
    drawer.setAttribute("aria-hidden", "true");
    burger?.classList.remove("open");
    burger?.setAttribute("aria-expanded", "false");
    document.body.classList.remove("mobile-drawer-locked");
  }
  injectModal();
  pendingTarget = { href, docName };
  document.getElementById("only-otp-pdf-doc").textContent = `Requested PDF: ${docName}`;
  document.getElementById("only-otp-err").style.display = "none";
  document.getElementById("only-otp-step-1").style.display = "grid";
  document.getElementById("only-otp-step-2").style.display = "none";
  const savedEmail = (() => {
    try { return localStorage.getItem("onlyos_gate_email") || ""; } catch { return ""; }
  })();
  if (savedEmail && !document.getElementById("only-otp-email").value) {
    document.getElementById("only-otp-email").value = savedEmail;
  }
  document.getElementById("only-otp-pdf-modal").classList.add("open");
  setTimeout(() => document.getElementById("only-otp-name")?.focus(), 80);
}

export async function initPdfOtpGate() {
  if (initialized) return;
  initialized = true;

  // 1. Check authoritative server HttpOnly cookie state
  try {
    const r = await fetch("/api/pdf-auth-status", { credentials: "same-origin" });
    const d = await r.json().catch(() => ({}));
    serverUnlocked = Boolean(d?.unlocked);
    verifiedEmail = d?.email || "";
  } catch {
    serverUnlocked = false;
  }

  // 2. Capture-phase click interceptor for EVERY /docs/*.pdf link on the page
  document.addEventListener(
    "click",
    (e) => {
      const link = e.target?.closest?.("a[href]");
      if (!link) return;
      const pdfPath = resolvePdfHref(link.getAttribute("href") || "");
      if (!pdfPath) return;

      const docName = getDocLabel(pdfPath, link.getAttribute("data-pdf-doc"));
      if (serverUnlocked) {
        // Already verified via HttpOnly cookie — allow open & silently log additional doc read
        const sess = (() => {
          try { return localStorage.getItem("onlyos_gate_session") || ""; } catch { return ""; }
        })();
        if (verifiedEmail && sess) {
          fetch("/api/commerce/leads/pdf", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${sess}`,
            },
            body: JSON.stringify({
              email: verifiedEmail,
              document: docName,
              source: window.location.pathname || "gate-storefront",
            }),
          }).catch(() => {});
        }
        return;
      }

      e.preventDefault();
      e.stopImmediatePropagation();
      openOtpGate(pdfPath, docName);
    },
    true
  );

  // 3. Auto-open when redirected by server.mjs from a direct /docs/*.pdf URL
  const unlockFile = new URLSearchParams(window.location.search).get("unlock");
  if (unlockFile && unlockFile.toLowerCase().endsWith(".pdf")) {
    const safeFile = unlockFile.replace(/[^a-zA-Z0-9._-]/g, "");
    const pdfPath = `/docs/${safeFile}`;
    if (serverUnlocked) {
      window.location.href = pdfPath;
    } else {
      openOtpGate(pdfPath, getDocLabel(pdfPath));
    }
  }
}

initPdfOtpGate();
