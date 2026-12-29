/**
 * Unified Responsive Desktop Dropdown + Mobile Drawer Navigation for GATE by ONLY
 * Automatically enhances <header class="nav"> on EVERY page (index, docs, audit,
 * partners, insights, dashboard, products/*) with:
 * - Touch/click/keyboard accessible desktop Products mega-menu
 * - Clean hamburger drawer below 960px with all sections in exact order + accordions
 * - Body scroll lock, Escape & outside-click close, and zero header overflow down to 320px
 */

let navInitialized = false;

function buildMobileDrawer() {
  if (document.getElementById("only-mobile-drawer")) return document.getElementById("only-mobile-drawer");

  const drawer = document.createElement("div");
  drawer.id = "only-mobile-drawer";
  drawer.className = "mobile-drawer";
  drawer.setAttribute("aria-hidden", "true");
  drawer.innerHTML = `
    <div class="mobile-drawer-inner">
      <div class="mobile-drawer-ctas">
        <a class="btn btn-primary" href="/#quick-start" data-mob-close>
          <svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
          Start Free 14-Day Pilot →
        </a>
        <a class="btn btn-elevated" href="/dashboard.html" data-mob-close>
          <svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
          My GATE Workspace
        </a>
      </div>

      <div class="mobile-sec-label">Explore GATE</div>
      <div class="mobile-link-list">
        <a class="mobile-link" href="/#verify" data-mob-close><span>01 · Live 819-Byte Order Demo</span><span class="m-arr">→</span></a>
        <a class="mobile-link" href="/#home-refund-sim" data-mob-close><span>02 · AI Refund Firewall Simulator</span><span class="m-arr">→</span></a>
        <a class="mobile-link" href="/audit.html" data-mob-close><span>03 · 100-Order Margin Audit (Free)</span><span class="m-arr">→</span></a>
        <a class="mobile-link" href="/#pricing" data-mob-close><span>04 · Pricing &amp; Founding 50%</span><span class="m-arr">→</span></a>
        <a class="mobile-link" href="/#adopt" data-mob-close><span>05 · 5-Minute Install Guide</span><span class="m-arr">→</span></a>
      </div>

      <!-- Collapsible Accordion 1: Products & Adapters -->
      <div class="mobile-acc open" data-mob-acc>
        <button type="button" class="mobile-acc-trigger" aria-expanded="true">
          <span>Products &amp; Stack Adapters</span>
          <svg class="mobile-acc-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
        </button>
        <div class="mobile-acc-panel">
          <a class="mobile-sub-item" href="/products/wasm-kernel.html" data-mob-close>
            <strong>819-Byte WASM Kernel</strong>
            <span>Zero-import formal math gate (6/6 laws across 2⁶⁴ inputs)</span>
          </a>
          <a class="mobile-sub-item" href="/products/medusa.html" data-mob-close>
            <strong>GATE for MedusaJS v2</strong>
            <span>Draft Orders, RFQ intake, CFO Firewall &amp; Admin UI</span>
          </a>
          <a class="mobile-sub-item" href="/products/vendure.html" data-mob-close>
            <strong>GATE for Vendure v2 / v3</strong>
            <span>Zero-sidecar wasmOnly OrderProcess plugin</span>
          </a>
          <a class="mobile-sub-item" href="/products/widget.html" data-mob-close>
            <strong>Embeddable Trust Widget</strong>
            <span>2-line Shadow DOM SHA-256 Trust Badge</span>
          </a>
          <a class="mobile-sub-item is-feature" href="/products/enterprise-pchi.html" data-mob-close>
            <strong>Enterprise VPC + ProgressEntity (PCHI)</strong>
            <span>Desired / Observed / Committed state triple &amp; 1.365M/s Rust core</span>
          </a>
          <a class="mobile-sub-item" href="/partners.html" data-mob-close>
            <strong>Agency Partner Kit (10 Stores)</strong>
            <span>Resale margin calculator &amp; client demo pack ($345/mo Founding)</span>
          </a>
        </div>
      </div>

      <!-- Collapsible Accordion 2: Documentation, Insights & Gated PDF Reports -->
      <div class="mobile-acc" data-mob-acc>
        <button type="button" class="mobile-acc-trigger" aria-expanded="false">
          <span>Documentation &amp; Reports (PDF)</span>
          <svg class="mobile-acc-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
        </button>
        <div class="mobile-acc-panel">
          <a class="mobile-sub-item" href="/docs.html" data-mob-close>
            <strong>Documentation Hub &amp; Glossary</strong>
            <span>Architecture, rollout readiness &amp; plain-English guide</span>
          </a>
          <a class="mobile-sub-item" href="/insights.html" data-mob-close>
            <strong>5 Silent Failures Blocking Enterprise AI</strong>
            <span>Flagship essay covering GATE, PCHI &amp; INTEGRITY</span>
          </a>
          <a class="mobile-sub-item" href="/docs/ONLY-Medusa-ProgressEntity-PCHI-Report.pdf" target="_blank" data-pdf-doc="ONLY Medusa + ProgressEntity (PCHI) Architecture Report" data-mob-close>
            <strong>Medusa + PCHI Architecture Report (PDF)</strong>
            <span>5-page branded report · 6-digit email verification</span>
          </a>
          <a class="mobile-sub-item" href="/docs/ONLY-CFO-CISO-Executive-One-Pager.pdf" target="_blank" data-pdf-doc="ONLY 1-Page Executive Decision Brief (CFO/CISO)" data-mob-close>
            <strong>1-Page Executive Brief · CFO/CISO (PDF)</strong>
            <span>Zero-jargon decision brief · 6-digit email verification</span>
          </a>
          <a class="mobile-sub-item" href="/docs/ONLYOS-Enterprise-B2B-Capabilities-Brief.pdf" target="_blank" data-pdf-doc="GATE Enterprise Platform Architecture" data-mob-close>
            <strong>Enterprise Capabilities Dossier (PDF)</strong>
            <span>5-page B2B governance &amp; compliance brief</span>
          </a>
          <a class="mobile-sub-item" href="/docs/ONLYOS-Formal-Verification-WASM-Kernel-Brief.pdf" target="_blank" data-pdf-doc="GATE Formal Proof Whitepaper" data-mob-close>
            <strong>819B WASM Formal Proof Whitepaper (PDF)</strong>
            <span>2⁶⁴ bitvector proofs &amp; nanosecond benchmarks</span>
          </a>
          <a class="mobile-sub-item" href="/docs/ONLY-Custom-Conditions-WASM-Guide.pdf" target="_blank" data-pdf-doc="GATE Custom Rules Engineering Guide" data-mob-close>
            <strong>Custom Rules &amp; Conditions Guide (PDF)</strong>
            <span>Runtime policy JSON &amp; custom .clvr formal laws</span>
          </a>
        </div>
      </div>

      <div class="mobile-sec-label" style="margin-top:14px;">ONLY Ecosystem</div>
      <a class="mobile-ecosystem-card" href="https://integrity.only.institute" target="_blank" rel="noopener" data-mob-close>
        <div>
          <strong>INTEGRITY by ONLY ↗</strong>
          <span>Self-repairing data integrity for archives &amp; telemetry ($0.002/doc)</span>
        </div>
      </a>
    </div>
  `;

  document.body.appendChild(drawer);
  return drawer;
}

export function initResponsiveNav() {
  if (navInitialized) return;
  navInitialized = true;

  const header = document.querySelector("header.nav");
  if (!header) return;
  const navInner = header.querySelector(".nav-inner");
  if (!navInner) return;

  // 1. Desktop dropdown click/keyboard support (prevents sticky hover glitches on touch tablets)
  header.querySelectorAll(".nav-dd").forEach((dd) => {
    const trigger = dd.querySelector(".nav-dd-trigger");
    if (!trigger) return;
    trigger.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const willOpen = !dd.classList.contains("open");
      header.querySelectorAll(".nav-dd.open").forEach((other) => {
        other.classList.remove("open");
        other.querySelector(".nav-dd-trigger")?.setAttribute("aria-expanded", "false");
      });
      if (willOpen) {
        dd.classList.add("open");
        trigger.setAttribute("aria-expanded", "true");
      }
    });
  });

  document.addEventListener("click", (e) => {
    if (!e.target?.closest?.(".nav-dd")) {
      header.querySelectorAll(".nav-dd.open").forEach((dd) => {
        dd.classList.remove("open");
        dd.querySelector(".nav-dd-trigger")?.setAttribute("aria-expanded", "false");
      });
    }
  });

  // 2. Inject Mobile Hamburger Button inside .nav-inner
  const drawer = buildMobileDrawer();
  let burger = header.querySelector("#only-mobile-burger");
  if (!burger) {
    burger = document.createElement("button");
    burger.id = "only-mobile-burger";
    burger.type = "button";
    burger.className = "mobile-nav-btn";
    burger.setAttribute("aria-label", "Open navigation menu");
    burger.setAttribute("aria-expanded", "false");
    burger.setAttribute("aria-controls", "only-mobile-drawer");
    burger.innerHTML = `<span></span><span></span>`;
    navInner.appendChild(burger);
  }

  function setDrawerOpen(open) {
    drawer.classList.toggle("open", open);
    burger.classList.toggle("open", open);
    drawer.setAttribute("aria-hidden", open ? "false" : "true");
    burger.setAttribute("aria-expanded", open ? "true" : "false");
    burger.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
    document.body.classList.toggle("mobile-drawer-locked", open);
  }

  burger.addEventListener("click", () => {
    setDrawerOpen(!drawer.classList.contains("open"));
  });

  // Accordions inside drawer
  drawer.querySelectorAll("[data-mob-acc]").forEach((acc) => {
    const btn = acc.querySelector(".mobile-acc-trigger");
    btn?.addEventListener("click", () => {
      const willOpen = !acc.classList.contains("open");
      acc.classList.toggle("open", willOpen);
      btn.setAttribute("aria-expanded", willOpen ? "true" : "false");
    });
  });

  // Close drawer when any navigation link is clicked
  drawer.querySelectorAll("[data-mob-close]").forEach((el) => {
    el.addEventListener("click", () => setDrawerOpen(false));
  });

  // Close on Escape or desktop resize
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      setDrawerOpen(false);
      header.querySelectorAll(".nav-dd.open").forEach((dd) => {
        dd.classList.remove("open");
        dd.querySelector(".nav-dd-trigger")?.setAttribute("aria-expanded", "false");
      });
    }
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 960 && drawer.classList.contains("open")) {
      setDrawerOpen(false);
    }
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initResponsiveNav);
} else {
  initResponsiveNav();
}
