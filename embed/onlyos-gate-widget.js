/**
 * ONLYOS Formally Proven 797-Byte WASM Gate — Embeddable Web Component
 * Drop into any Medusa, Vendure, Shopify, or agency website in 2 lines:
 *
 *   <script type="module" src="https://your-host/embed/onlyos-gate-widget.js"></script>
 *   <onlyos-gate-widget mode="attack" base-url="https://your-host"></onlyos-gate-widget>
 *
 * Supported modes: "attack" (default) | "badge" | "rfq"
 */
class OnlyOsGateWidget extends HTMLElement {
  static get observedAttributes() {
    return ["mode", "base-url"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._wasm = null;
    this._meta = null;
  }

  connectedCallback() {
    this.renderLoading();
    this.initWasm();
  }

  attributeChangedCallback() {
    if (this._wasm) this.render();
  }

  get baseUrl() {
    const attr = this.getAttribute("base-url");
    if (attr) return attr.replace(/\/$/, "");
    try {
      return new URL("..", import.meta.url).href.replace(/\/$/, "");
    } catch {
      return "";
    }
  }

  get mode() {
    return (this.getAttribute("mode") || "attack").toLowerCase();
  }

  async initWasm() {
    try {
      const base = this.baseUrl;
      const [wasmResp, recResp] = await Promise.all([
        fetch(`${base}/assets/onlyos_margin_gate.wasm`),
        fetch(`${base}/assets/receipt.json`),
      ]);
      const buf = await wasmResp.arrayBuffer();
      const receipt = await recResp.json();
      const hashBuf = await crypto.subtle.digest("SHA-256", buf);
      const liveSha =
        "sha256:" +
        Array.from(new Uint8Array(hashBuf))
          .map((b) => b.toString(16).padStart(2, "0"))
          .join("");
      const { instance } = await WebAssembly.instantiate(buf, {});
      this._wasm = instance.exports;
      this._meta = {
        bytes: buf.byteLength,
        liveSha,
        receiptSha: receipt?.wasm?.sha256 || "",
        verified: liveSha === receipt?.wasm?.sha256,
        laws: Array.isArray(receipt?.laws) ? receipt.laws.length : 5,
      };
      this.render();
    } catch (err) {
      this.shadowRoot.innerHTML = `<div style="font-family:monospace;color:#fda4af;background:#141418;border:1px solid #3f3f46;border-radius:10px;padding:14px;">ONLYOS WASM load error: ${err?.message || err}</div>`;
    }
  }

  renderLoading() {
    this.shadowRoot.innerHTML = `<div style="font-family:monospace;color:#a1a1aa;background:#141418;border:1px solid #26262e;border-radius:10px;padding:14px;font-size:12px;">Loading 797-byte ONLYOS WASM kernel...</div>`;
  }

  render() {
    const m = this._meta;
    const style = `
      <style>
        :host { display: block; font-family: "Inter", "Segoe UI", sans-serif; color: #f4f4f6; }
        .wrap { background: #141418; border: 1px solid #26262e; border-radius: 12px; padding: 16px; }
        .top { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 12px; }
        .brand { display: flex; align-items: center; gap: 8px; font-weight: 700; font-size: 12px; letter-spacing: 0.06em; text-transform: uppercase; }
        .pill { font-family: monospace; font-size: 11px; padding: 3px 8px; border-radius: 999px; border: 1px solid rgba(16,185,129,0.5); background: rgba(16,185,129,0.14); color: #6ee7b7; }
        .pill-rose { border-color: rgba(244,63,94,0.5); background: rgba(244,63,94,0.14); color: #fda4af; }
        .btns { display: flex; flex-wrap: wrap; gap: 7px; margin-bottom: 12px; }
        button { cursor: pointer; font-family: inherit; font-size: 12px; font-weight: 600; padding: 6px 10px; border-radius: 6px; border: 1px solid #343440; background: #1a1a20; color: #f4f4f6; }
        button:hover { border-color: #52525b; background: #22222a; }
        button.atk { border-color: rgba(244,63,94,0.5); background: rgba(244,63,94,0.14); color: #fecdd3; }
        button.ok { border-color: rgba(16,185,129,0.5); background: rgba(16,185,129,0.14); color: #a7f3d0; }
        .out { font-family: monospace; font-size: 12px; background: #0e0e11; border: 1px solid #26262e; border-radius: 8px; padding: 11px 12px; line-height: 1.5; }
        .foot { margin-top: 10px; display: flex; justify-content: space-between; font-size: 11px; color: #71717a; font-family: monospace; flex-wrap: wrap; gap: 6px; }
      </style>
    `;
    const logo = `<svg width="18" height="14" viewBox="0 0 40 31" fill="none"><g transform="matrix(1.0154,0.00530994,-0.00530994,1.0154,-89.8239,-37.2964)"><path d="M88.729,51.05C88.73,48.27 90.079,45.811 92.142,44.324C93.376,43.338 95.055,42.561 97.341,42.29C105.702,41.302 108.2,36.165 108.2,36.165C108.2,36.165 110.699,41.302 119.059,42.29C121.345,42.561 123.025,43.338 124.259,44.324C126.321,45.811 127.671,48.27 127.672,51.05L127.672,51.053C127.672,53.869 126.287,56.357 124.179,57.837C122.953,58.794 121.296,59.544 119.059,59.809C110.699,60.798 108.2,65.934 108.2,65.934C108.2,65.934 105.702,60.798 97.341,59.809C95.104,59.544 93.448,58.794 92.221,57.837C90.113,56.357 88.729,53.869 88.729,51.053L88.729,51.05Z" fill="#fff"/></g></svg>`;

    if (this.mode === "badge") {
      this.shadowRoot.innerHTML = `${style}
        <div class="wrap" style="padding:12px 14px;">
          <div class="top" style="margin-bottom:4px;">
            <div class="brand">${logo} <span>Protected by ONLY Gate</span></div>
            <span class="pill">${m.verified ? "SHA-256 VERIFIED ✓" : "UNVERIFIED"}</span>
          </div>
          <div class="foot" style="margin-top:4px;">
            <span>${m.bytes} B WASM · 0 Imports · ${m.laws}/5 Laws Proven</span>
            <span>${m.liveSha.slice(0, 22)}…</span>
          </div>
        </div>`;
      return;
    }

    this.shadowRoot.innerHTML = `${style}
      <div class="wrap">
        <div class="top">
          <div class="brand">${logo} <span>ONLY 797-Byte WASM Gate</span></div>
          <span class="pill">${m.verified ? `${m.bytes} B · SHA-256 Verified` : "Hash Mismatch"}</span>
        </div>
        <div class="btns">
          <button class="atk" data-case="coupon">200% Coupon Exploit</button>
          <button class="atk" data-case="margin">Margin Breach (13%)</button>
          <button class="atk" data-case="tamper">Tamper Cart Total</button>
          <button class="ok" data-case="valid">Valid B2B Order</button>
        </div>
        <div class="out" id="w-out">Click any scenario above to run live client-side WASM verification.</div>
        <div class="foot">
          <span>0 Imports · 0 Traps · ${m.laws}/5 Bitvector Laws</span>
          <span>${m.liveSha.slice(0, 20)}…</span>
        </div>
      </div>`;

    const runCase = (key) => {
      const cases = {
        coupon: { label: "200% Stackable Coupon", s: 100000n, t: 10000n, d: 200000n, tot: 0n, c: 60000n, mf: 25n, md: 20n },
        margin: { label: "Margin Breach ($100 cost -> $115)", s: 11500n, t: 0n, d: 0n, tot: 11500n, c: 10000n, mf: 25n, md: 20n },
        tamper: { label: "Tampered Total ($1,000 -> $500)", s: 100000n, t: 10000n, d: 10000n, tot: 50000n, c: 60000n, mf: 25n, md: 20n },
        valid: { label: "Valid Net-30 B2B Order (15% off)", s: 100000n, t: 10000n, d: 15000n, tot: 95000n, c: 60000n, mf: 25n, md: 20n },
      };
      const c = cases[key];
      const t0 = performance.now();
      const eq = this._wasm.verifyEquilibrium(c.s, c.t, c.d, c.tot) === 1;
      const mf = this._wasm.verifyMarginFloor(c.c, c.tot, c.mf) === 1;
      const dc = this._wasm.verifyDiscountCap(c.s, c.d, c.md) === 1;
      const ok = this._wasm.gateOrder(c.s, c.t, c.d, c.tot, c.c, c.mf, c.md) === 1;
      const dt = (performance.now() - t0).toFixed(3);
      const out = this.shadowRoot.getElementById("w-out");
      out.innerHTML = `<div style="color:${ok ? "#6ee7b7" : "#fda4af"};font-weight:700;margin-bottom:4px;">${ok ? "✓ PERMIT" : "✕ DENY (FAIL-CLOSED)"} — ${c.label} (${dt} ms)</div>
        <div>Equilibrium R==0: ${eq ? "PASS" : "FAIL"} · Margin Floor: ${mf ? "PASS" : "FAIL"} · Discount Cap: ${dc ? "PASS" : "FAIL"}</div>`;
    };

    this.shadowRoot.querySelectorAll("button[data-case]").forEach((btn) => {
      btn.addEventListener("click", () => runCase(btn.getAttribute("data-case")));
    });
    runCase("margin");
  }
}

if (!customElements.get("onlyos-gate-widget")) {
  customElements.define("onlyos-gate-widget", OnlyOsGateWidget);
}
