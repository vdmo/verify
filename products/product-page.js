import "/pdf-gate.js";

// Shared interactive Stripe Checkout (with FOUNDER50 lifetime discount) + PDF Lead Gate for /products/*.html
const $ = (id) => document.getElementById(id);
const PDF_KEY = "only_pdf_unlocked_v1";

const PRODUCTS = {
  STARTER: { name: "819B WASM Kernel · Starter", monthly: 490, annual: 4900, meta: "1 production store · Full 819B WASM gate + Offline Ed25519 license" },
  MEDUSA_V2_PLUGIN: { name: "GATE for MedusaJS v2", monthly: 490, annual: 4900, meta: "1 production MedusaJS v2 store · Draft Orders, RFQ, CFO Firewall & Admin UI" },
  AGENCY_PARTNER: { name: "Agency Partner (10 Stores)", monthly: 690, annual: 6900, meta: "Up to 10 client stores · All adapters + Embeddable Widget + Resell Rights" },
  VENDURE_PLUGIN: { name: "GATE for Vendure v2 / v3", monthly: 490, annual: 4900, meta: "1 production Vendure v2/v3 store · Zero-sidecar wasmOnly OrderProcess" },
  EMBED_WIDGET: { name: "Embeddable Trust Widget", monthly: 99, annual: 990, meta: "Up to 10 domains · Shadow DOM live SHA-256 Trust Badge & Attack Sandbox" },
  ENTERPRISE_VPC: { name: "Enterprise VPC + ProgressEntity PCHI", monthly: 2000, annual: 20000, meta: "Unlimited air-gapped stores · PCHI State Triple, ERP Shadow-Drift & Rust 8.60 ns core" },
  CUSTOM_CLVR_KERNEL: { name: "Custom .clvr Formal Kernel", one_time: 2500, meta: "Bespoke 2^64 bitvector-proven WASM build + clever-trust-receipt/1" },
};

let billing = "monthly";
let founder50 = true;
let activeTier = "STARTER";
let pendingSandboxId = null;
let issuedKey = "";
let pendingPdf = { href: "", docName: "" };

function getSavedLead() {
  try { return JSON.parse(localStorage.getItem(PDF_KEY) || "null"); } catch { return null; }
}

function updatePrices() {
  document.querySelectorAll("[data-p-price]").forEach((el) => {
    const tid = el.getAttribute("data-p-price");
    const spec = PRODUCTS[tid];
    if (!spec) return;
    const base = spec.one_time ?? (billing === "annual" ? spec.annual : spec.monthly);
    const finalAmt = founder50 ? Math.round(base * 0.5) : base;
    el.textContent = `$${finalAmt.toLocaleString()}`;
    const st = document.querySelector(`[data-p-strike="${tid}"]`);
    if (st) {
      st.textContent = `$${base.toLocaleString()}`;
      st.style.display = founder50 ? "inline" : "none";
    }
  });
  document.querySelectorAll("[data-p-period]").forEach((el) => {
    el.textContent = billing === "annual" ? "/yr" : "/mo";
  });
}

function injectModals() {
  if ($("p-checkout-modal")) return;
  const wrap = document.createElement("div");
  wrap.innerHTML = `
  <div id="p-checkout-modal" class="only-modal-backdrop" role="dialog" aria-modal="true">
    <div class="only-modal">
      <div class="only-modal-head">
        <div>
          <span class="tag tag-sage">MedusaJS + Stripe · FOUNDER50</span>
          <h3 id="p-co-title" style="font-size:18px; color:#f4f5f8; margin-top:6px;">Purchase License</h3>
          <p id="p-co-sub" style="font-size:12.5px; color:var(--ink-secondary);"></p>
        </div>
        <button type="button" class="only-modal-close" data-p-close="p-checkout-modal">✕</button>
      </div>
      <div class="only-modal-summary">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <strong id="p-co-name" style="color:#f2f4f8;"></strong>
          <strong id="p-co-price" style="font-family:var(--mono); color:#b7e2cd;"></strong>
        </div>
        <span id="p-co-meta" style="font-size:12px; color:var(--ink-secondary);"></span>
      </div>
      <div id="p-co-err" class="only-modal-err"></div>
      <div id="p-co-form" style="display:flex; flex-direction:column; gap:10px;">
        <div class="grid-2" style="gap:10px;">
          <div class="field"><label>Your Name</label><input id="p-name" type="text" placeholder="Jordan Lee" /></div>
          <div class="field"><label>Company / Agency</label><input id="p-company" type="text" placeholder="37.agency" /></div>
        </div>
        <div class="field"><label>Work Email</label><input id="p-email" type="email" placeholder="jordan@company.com" /></div>
        <div style="display:flex; justify-content:flex-end; gap:8px;">
          <button type="button" class="btn btn-sm" data-p-close="p-checkout-modal">Cancel</button>
          <button type="button" id="p-co-go" class="btn btn-sm btn-primary">Continue to Stripe Payment →</button>
        </div>
      </div>
      <div id="p-co-sandbox" style="display:none; flex-direction:column; gap:12px;">
        <div class="stripe-card-pill"><span>Stripe Test Card · VISA •••• 4242</span><span class="tag tag-sand">Sandbox</span></div>
        <div style="display:flex; justify-content:flex-end; gap:8px;">
          <button type="button" id="p-co-confirm" class="btn btn-sm btn-sage">Complete Order &amp; Mint Key ✓</button>
        </div>
      </div>
      <div id="p-co-done" style="display:none; flex-direction:column; gap:12px;">
        <div class="only-modal-ok"><strong id="p-done-h"></strong><span id="p-done-m" style="font-family:var(--mono); font-size:11.5px;"></span></div>
        <pre id="p-done-k" class="code" style="border:1px solid #2b3242; border-radius:8px; background:#090b0f; max-height:120px;"></pre>
        <div style="display:flex; justify-content:flex-end; gap:8px;">
          <button type="button" id="p-copy-k" class="btn btn-sm btn-sage">Copy Key</button>
          <button type="button" class="btn btn-sm btn-primary" data-p-close="p-checkout-modal">Done</button>
        </div>
      </div>
    </div>
  </div>
  <div id="p-pdf-modal" class="only-modal-backdrop" role="dialog" aria-modal="true">
    <div class="only-modal">
      <div class="only-modal-head">
        <div>
          <span class="tag tag-sage">GATE Documentation Access · Unlock Once</span>
          <h3 style="font-size:18px; color:#f4f5f8; margin-top:6px;">Unlock GATE Documentation</h3>
          <p id="p-pdf-doc" style="font-size:12.5px; color:var(--ink-secondary);"></p>
        </div>
        <button type="button" class="only-modal-close" data-p-close="p-pdf-modal">✕</button>
      </div>
      <div id="p-pdf-err" class="only-modal-err"></div>
      <div class="grid-2" style="gap:10px;">
        <div class="field"><label>Your Name</label><input id="p-lead-name" type="text" placeholder="Alex Rivera" /></div>
        <div class="field"><label>Company / Agency</label><input id="p-lead-company" type="text" placeholder="37.agency" /></div>
      </div>
      <div class="grid-2" style="gap:10px;">
        <div class="field"><label>Work Email</label><input id="p-lead-email" type="email" placeholder="alex@company.com" /></div>
        <div class="field"><label>Primary Stack</label>
          <select id="p-lead-stack"><option>MedusaJS v2</option><option>Vendure v2 / v3</option><option>Enterprise VPC / ERP</option><option>Any Website / Widget</option></select>
        </div>
      </div>
      <div style="display:flex; justify-content:flex-end; gap:8px;">
        <button type="button" class="btn btn-sm" data-p-close="p-pdf-modal">Cancel</button>
        <button type="button" id="p-pdf-go" class="btn btn-sm btn-primary">Unlock &amp; Open Document →</button>
      </div>
    </div>
  </div>
  <div id="p-portal-modal" class="only-modal-backdrop" role="dialog" aria-modal="true">
    <div class="only-modal" style="max-width:620px;">
      <div class="only-modal-head">
        <div>
          <span class="tag tag-sage">ONLY Client Portal · Powered by MedusaJS</span>
          <h3 style="font-size:18px; color:#f4f5f8; margin-top:6px;">Client Account, Licenses &amp; Downloads</h3>
          <p style="font-size:12.5px; color:var(--ink-secondary);">Access your Ed25519 keys, Medusa orders, CRM onboarding status, and unlocked ONLY documentation.</p>
        </div>
        <button type="button" class="only-modal-close" data-p-close="p-portal-modal">✕</button>
      </div>
      <div style="display:flex; gap:8px; align-items:flex-end;">
        <div class="field" style="flex:1;"><label>Client Work Email</label><input id="p-portal-email" type="email" placeholder="you@company.com" /></div>
        <button type="button" id="p-portal-go" class="btn btn-sm btn-primary" style="height:38px;">Access Account</button>
      </div>
      <div id="p-portal-err" class="only-modal-err"></div>
      <div id="p-portal-res" style="display:flex; flex-direction:column; gap:10px;"></div>
    </div>
  </div>`;
  document.body.appendChild(wrap);

  document.querySelectorAll("[data-p-close]").forEach((b) =>
    b.addEventListener("click", () => $(b.getAttribute("data-p-close")).classList.remove("open"))
  );
  document.querySelectorAll(".only-modal-backdrop").forEach((bd) =>
    bd.addEventListener("click", (e) => { if (e.target === bd) bd.classList.remove("open"); })
  );

  $("p-co-go").addEventListener("click", async () => {
    const name = ($("p-name").value || "").trim();
    const company = ($("p-company").value || "").trim();
    const email = ($("p-email").value || "").trim();
    const err = $("p-co-err");
    err.style.display = "none";
    if (company.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      err.textContent = "Please enter your company name and a valid work email.";
      err.style.display = "block";
      return;
    }
    const btn = $("p-co-go");
    btn.disabled = true;
    btn.textContent = "Opening Stripe Checkout…";
    try {
      const spec = PRODUCTS[activeTier];
      const r = await fetch("/api/commerce/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tier: activeTier,
          billing_cycle: spec?.one_time ? "one_time" : billing,
          promo_code: founder50 ? "FOUNDER50" : undefined,
          name,
          company,
          email,
          success_url: `${window.location.origin}/dashboard.html`,
          cancel_url: window.location.href,
        }),
      });
      const d = await r.json();
      if (!r.ok || !d?.ok) {
        err.textContent = d?.error || "Checkout error";
        err.style.display = "block";
      } else if (d.mode === "stripe_live" && d.checkout_url) {
        window.location.href = d.checkout_url;
        return;
      } else if (d.mode === "stripe_sandbox") {
        pendingSandboxId = d.checkout_id;
        $("p-co-form").style.display = "none";
        $("p-co-sandbox").style.display = "flex";
      }
    } catch (e) {
      err.textContent = e?.message || "Network error";
      err.style.display = "block";
    } finally {
      btn.disabled = false;
      btn.textContent = "Continue to Stripe Payment →";
    }
  });

  $("p-co-confirm").addEventListener("click", async () => {
    if (!pendingSandboxId) return;
    const r = await fetch("/api/commerce/checkout/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ license_id: pendingSandboxId }),
    });
    const d = await r.json();
    if (d?.ok && d?.license) {
      if (d.session_token) {
        try { localStorage.setItem("gate_verified_session_v1", d.session_token); } catch {}
        window.location.href = `/dashboard.html?welcome=1&tier=${encodeURIComponent(d.license.tier || "")}&license_id=${encodeURIComponent(d.license.id || "")}`;
        return;
      }
      issuedKey = d.license.license_key;
      $("p-co-sandbox").style.display = "none";
      $("p-co-done").style.display = "flex";
      $("p-done-h").textContent = `✓ License ${d.license.id} Active`;
      $("p-done-m").textContent = `${d.license.tier} · ${d.license.max_tenants} stores · Order ${d.license.medusa_order_id || "synced"}`;
      $("p-done-k").textContent = `ONLYOS_LICENSE_KEY=${issuedKey}`;
    }
  });

  $("p-copy-k").addEventListener("click", async () => {
    if (!issuedKey) return;
    await navigator.clipboard.writeText(`ONLYOS_LICENSE_KEY=${issuedKey}`);
    $("p-copy-k").textContent = "Copied ✓";
  });

  $("p-pdf-go").addEventListener("click", async () => {
    const name = ($("p-lead-name").value || "").trim();
    const company = ($("p-lead-company").value || "").trim();
    const email = ($("p-lead-email").value || "").trim();
    const stack = $("p-lead-stack").value;
    const err = $("p-pdf-err");
    err.style.display = "none";
    if (name.length < 2 || company.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      err.textContent = "Please fill in your name, company, and work email.";
      err.style.display = "block";
      return;
    }
    const r = await fetch("/api/commerce/leads/pdf", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, company, email, stack, document: pendingPdf.docName }),
    });
    const d = await r.json();
    if (d?.ok) {
      localStorage.setItem(PDF_KEY, JSON.stringify({ name, company, email, stack, unlock_token: d.unlock_token }));
      $("p-pdf-modal").classList.remove("open");
      if (pendingPdf.href) window.open(pendingPdf.href, "_blank", "noopener");
    } else {
      err.textContent = d?.error || "Could not unlock document.";
      err.style.display = "block";
    }
  });

  $("p-portal-go").addEventListener("click", async () => {
    const email = ($("p-portal-email").value || "").trim();
    const err = $("p-portal-err");
    const res = $("p-portal-res");
    err.style.display = "none";
    res.innerHTML = "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      err.textContent = "Please enter your work email.";
      err.style.display = "block";
      return;
    }
    const r = await fetch("/api/commerce/portal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const d = await r.json();
    if (!r.ok || !d?.ok) {
      err.textContent = d?.error || "Portal error";
      err.style.display = "block";
      return;
    }
    if (!d.has_account) {
      res.innerHTML = `<div class="only-modal-summary" style="color:var(--ink-secondary);">No account found for ${email} yet.</div>`;
      return;
    }
    localStorage.setItem(PDF_KEY, JSON.stringify({ name: d.company || email, email, company: d.company || "", stack: "ONLY Client Portal", unlock_token: "portal_verified" }));
    const lics = (d.licenses || []).map((l) => `<div class="portal-license-item"><div style="display:flex;justify-content:space-between;"><strong>${l.id} · ${l.company}</strong><span class="tag tag-sage">${l.tier} · ${l.status}</span></div><div style="font-family:var(--mono);font-size:11px;color:var(--ink-secondary);">${l.max_tenants} stores · Expires ${String(l.expires_at).slice(0, 10)}${l.medusa_order_id ? ` · ${l.medusa_order_id}` : ""}</div></div>`).join("");
    const dls = (d.downloads || []).map((dl) => `<div class="portal-license-item" style="flex-direction:row;align-items:center;justify-content:space-between;"><strong>${dl.label}</strong><a class="code-copy-btn is-sage" href="${dl.href}" ${dl.download ? "download" : 'target="_blank"'}>${dl.download ? "Download ↓" : "Open ↗"}</a></div>`).join("");
    res.innerHTML = `<div class="only-modal-summary"><strong style="color:#f4f5f8;">${d.company || email}</strong><span style="font-family:var(--mono);font-size:11px;color:#9ad3b7;">${(d.licenses || []).length} Keys · ${(d.orders || []).length} Medusa Orders · All ONLY Docs Unlocked</span></div>${lics}${dls}`;
  });
}

function openProductCheckout(tierId) {
  injectModals();
  activeTier = tierId;
  const spec = PRODUCTS[tierId] || PRODUCTS.STARTER;
  const isOne = Boolean(spec.one_time);
  const base = spec.one_time ?? (billing === "annual" ? spec.annual : spec.monthly);
  const finalAmt = founder50 ? Math.round(base * 0.5) : base;
  const per = isOne ? "one-time" : billing === "annual" ? "/ yr" : "/ mo";

  $("p-co-title").textContent = `Purchase ${spec.name}`;
  $("p-co-sub").textContent = founder50
    ? "FOUNDER50 (50% off lifetime) applied automatically at Stripe Checkout."
    : "Creates a MedusaJS order & mints your Ed25519 license key.";
  $("p-co-name").textContent = spec.name;
  $("p-co-price").textContent = founder50 ? `$${finalAmt.toLocaleString()} ${per} (was $${base.toLocaleString()})` : `$${finalAmt.toLocaleString()} ${per}`;
  $("p-co-meta").textContent = spec.meta;

  const saved = getSavedLead();
  if (saved) {
    if (!$("p-name").value && saved.name) $("p-name").value = saved.name;
    if (!$("p-company").value && saved.company) $("p-company").value = saved.company;
    if (!$("p-email").value && saved.email) $("p-email").value = saved.email;
  }
  $("p-co-err").style.display = "none";
  $("p-co-form").style.display = "flex";
  $("p-co-sandbox").style.display = "none";
  $("p-co-done").style.display = "none";
  $("p-checkout-modal").classList.add("open");
}

export function initProductPage() {
  injectModals();
  document.querySelectorAll(".nav-dd-trigger").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      btn.closest(".nav-dd")?.classList.toggle("open");
    });
  });
  document.addEventListener("click", () => {
    document.querySelectorAll(".nav-dd.open").forEach((d) => d.classList.remove("open"));
  });
  document.querySelectorAll("[data-p-billing]").forEach((b) =>
    b.addEventListener("click", () => {
      billing = b.getAttribute("data-p-billing");
      document.querySelectorAll("[data-p-billing]").forEach((x) => x.classList.toggle("active", x === b));
      updatePrices();
    })
  );
  const ft = $("p-founder50");
  if (ft) {
    ft.addEventListener("change", (e) => {
      founder50 = Boolean(e.target.checked);
      updatePrices();
    });
  }
  document.querySelectorAll("[data-p-buy]").forEach((b) =>
    b.addEventListener("click", () => openProductCheckout(b.getAttribute("data-p-buy")))
  );
  document.querySelectorAll("[data-p-portal]").forEach((b) =>
    b.addEventListener("click", () => {
      const saved = getSavedLead();
      if (saved?.email && !$("p-portal-email").value) $("p-portal-email").value = saved.email;
      $("p-portal-err").style.display = "none";
      $("p-portal-modal").classList.add("open");
    })
  );
  document.querySelectorAll("a[data-pdf-doc]").forEach((a) =>
    a.addEventListener("click", (e) => {
      const saved = getSavedLead();
      const docName = a.getAttribute("data-pdf-doc");
      if (saved?.unlock_token) {
        fetch("/api/commerce/leads/pdf", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...saved, document: docName }),
        }).catch(() => {});
        return;
      }
      e.preventDefault();
      pendingPdf = { href: a.getAttribute("href"), docName };
      $("p-pdf-doc").textContent = `Requested document: ${docName}`;
      $("p-pdf-modal").classList.add("open");
    })
  );
  updatePrices();
}
