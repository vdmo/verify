/**
 * GATE by ONLY — Hardened 797-Byte WASM Verification Web Component (v1.1)
 *
 * Security model:
 *  - Pins the audited WASM SHA-256 hash and exact byte length inside this script
 *    (can be overridden via `expected-sha256` / `expected-bytes` attributes for custom .clvr builds).
 *  - Verifies byte length, SHA-256 digest, 0 WASM imports, and required exports BEFORE instantiation.
 *  - Fails closed on any mismatch (never instantiates an unverified module, never displays a healthy badge).
 *  - Builds all dynamic DOM text exclusively with `textContent` (zero innerHTML interpolation / zero XSS).
 *  - Client-side verification badge & sandbox only — backend checkout enforcement must be tested separately.
 *
 * Usage:
 *   <script type="module" src="https://gate.only.institute/embed/onlyos-gate-widget.js"></script>
 *   <onlyos-gate-widget mode="badge" base-url="https://gate.only.institute"></onlyos-gate-widget>
 *
 * Supported modes: "badge" | "attack" (interactive sandbox, default)
 */

const PINNED_WASM_SHA256 =
  "sha256:d5692f7601165b544728c7dca66ba7ae791f2d3b4c55d1718ffba608102d69bd";
const PINNED_WASM_BYTES = 797;
const REQUIRED_EXPORTS = [
  "verifyEquilibrium",
  "verifyMarginFloor",
  "verifyDiscountCap",
  "gateOrder",
];

function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "className") node.className = v;
    else if (k === "textContent") node.textContent = v;
    else if (k === "style" && typeof v === "string") node.setAttribute("style", v);
    else if (k.startsWith("data-")) node.setAttribute(k, String(v));
    else if (k in node) node[k] = v;
    else node.setAttribute(k, String(v));
  }
  for (const child of children) {
    if (child == null) continue;
    node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
  }
  return node;
}

function buildLogoSvg() {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("width", "18");
  svg.setAttribute("height", "14");
  svg.setAttribute("viewBox", "0 0 40 31");
  svg.setAttribute("fill", "none");
  svg.setAttribute("aria-hidden", "true");
  const g = document.createElementNS(ns, "g");
  g.setAttribute("transform", "matrix(1.0154,0.00530994,-0.00530994,1.0154,-89.8239,-37.2964)");
  const path = document.createElementNS(ns, "path");
  path.setAttribute(
    "d",
    "M88.729,51.05C88.73,48.27 90.079,45.811 92.142,44.324C93.376,43.338 95.055,42.561 97.341,42.29C105.702,41.302 108.2,36.165 108.2,36.165C108.2,36.165 110.699,41.302 119.059,42.29C121.345,42.561 123.025,43.338 124.259,44.324C126.321,45.811 127.671,48.27 127.672,51.05L127.672,51.053C127.672,53.869 126.287,56.357 124.179,57.837C122.953,58.794 121.296,59.544 119.059,59.809C110.699,60.798 108.2,65.934 108.2,65.934C108.2,65.934 105.702,60.798 97.341,59.809C95.104,59.544 93.448,58.794 92.221,57.837C90.113,56.357 88.729,53.869 88.729,51.053L88.729,51.05Z"
  );
  path.setAttribute("fill", "#ffffff");
  g.appendChild(path);
  svg.appendChild(g);
  return svg;
}

const WIDGET_CSS = `
  :host { display: block; font-family: "Plus Jakarta Sans", "Inter", "Segoe UI", sans-serif; color: #f4f4f6; }
  .wrap { background: #141418; border: 1px solid #26262e; border-radius: 12px; padding: 16px; }
  .wrap.fail { border-color: rgba(244,63,94,0.55); background: #181216; }
  .top { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 10px; }
  .brand { display: flex; align-items: center; gap: 8px; font-weight: 700; font-size: 12px; letter-spacing: 0.05em; text-transform: uppercase; }
  .pill { font-family: monospace; font-size: 11px; padding: 3px 9px; border-radius: 999px; border: 1px solid rgba(124,184,154,0.5); background: rgba(124,184,154,0.14); color: #9ad3b7; }
  .pill.fail { border-color: rgba(244,63,94,0.55); background: rgba(244,63,94,0.15); color: #fda4af; }
  .btns { display: flex; flex-wrap: wrap; gap: 7px; margin-bottom: 12px; }
  button { cursor: pointer; font-family: inherit; font-size: 12px; font-weight: 600; padding: 6px 10px; border-radius: 6px; border: 1px solid #343440; background: #1a1a20; color: #f4f4f6; }
  button:hover { border-color: #52525b; background: #22222a; }
  button.atk { border-color: rgba(244,63,94,0.45); background: rgba(244,63,94,0.12); color: #fecdd3; }
  button.ok { border-color: rgba(124,184,154,0.45); background: rgba(124,184,154,0.12); color: #b7e4cc; }
  .custom-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(105px, 1fr)); gap: 7px; margin-bottom: 10px; }
  .field { display: flex; flex-direction: column; gap: 3px; font-family: monospace; font-size: 10px; color: #9ca3af; }
  .field input { background: #0d0e12; border: 1px solid #2e3240; color: #f4f4f6; border-radius: 6px; padding: 5px 7px; font-family: monospace; font-size: 11.5px; width: 100%; box-sizing: border-box; }
  .out { font-family: monospace; font-size: 12px; background: #0e0e11; border: 1px solid #26262e; border-radius: 8px; padding: 11px 12px; line-height: 1.55; }
  .out-title { font-weight: 700; margin-bottom: 4px; }
  .out-title.pass { color: #9ad3b7; }
  .out-title.deny { color: #fda4af; }
  .out-sub { color: #a1a1aa; font-size: 11px; margin-top: 4px; }
  .foot { margin-top: 10px; display: flex; justify-content: space-between; font-size: 11px; color: #8b8d98; font-family: monospace; flex-wrap: wrap; gap: 6px; }
`;

class OnlyOsGateWidget extends HTMLElement {
  static get observedAttributes() {
    return ["mode", "base-url", "expected-sha256", "expected-bytes"];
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
    if (this._meta) this.render();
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
    const raw = (this.getAttribute("mode") || "attack").toLowerCase();
    return raw === "badge" ? "badge" : "attack";
  }

  get expectedSha256() {
    const attr = (this.getAttribute("expected-sha256") || "").trim().toLowerCase();
    return attr || PINNED_WASM_SHA256;
  }

  get expectedBytes() {
    const raw = this.getAttribute("expected-bytes");
    if (raw && /^\d+$/.test(raw.trim())) return Number(raw.trim());
    return this.getAttribute("expected-sha256") ? null : PINNED_WASM_BYTES;
  }

  renderLoading() {
    const style = el("style", { textContent: WIDGET_CSS });
    const box = el("div", {
      className: "wrap",
      style: "font-family:monospace;color:#a1a1aa;font-size:12px;",
      textContent: "Verifying pinned GATE WASM kernel SHA-256...",
    });
    this.shadowRoot.replaceChildren(style, box);
  }

  renderFailure(reason) {
    // Strictly fail-closed: clear any WASM reference and render with textContent only (zero XSS)
    this._wasm = null;
    this._meta = null;
    const style = el("style", { textContent: WIDGET_CSS });
    const top = el("div", { className: "top", style: "margin-bottom:6px;" }, [
      el("div", { className: "brand" }, [buildLogoSvg(), el("span", { textContent: "GATE Kernel Verification Halted" })]),
      el("span", { className: "pill fail", textContent: "VERIFICATION FAILED" }),
    ]);
    const detail = el("div", {
      className: "out",
      style: "color:#fda4af;",
      textContent: reason || "Verification unavailable",
    });
    const foot = el("div", { className: "foot" }, [
      el("span", { textContent: "Fail-closed · Unverified module was NOT instantiated" }),
    ]);
    const wrap = el("div", { className: "wrap fail" }, [top, detail, foot]);
    this.shadowRoot.replaceChildren(style, wrap);
  }

  async initWasm() {
    try {
      const base = this.baseUrl;
      const [wasmResp, recResp] = await Promise.all([
        fetch(`${base}/assets/onlyos_margin_gate.wasm`),
        fetch(`${base}/assets/receipt.json`),
      ]);
      if (!wasmResp.ok) throw new Error(`Kernel fetch failed (HTTP ${wasmResp.status})`);
      if (!recResp.ok) throw new Error(`Receipt fetch failed (HTTP ${recResp.status})`);

      const buf = await wasmResp.arrayBuffer();
      const receipt = await recResp.json();

      // 1. Verify exact pinned byte size (when default kernel or expected-bytes is set)
      const expBytes = this.expectedBytes;
      if (expBytes !== null && buf.byteLength !== expBytes) {
        throw new Error(`Kernel size mismatch: expected ${expBytes} B, got ${buf.byteLength} B`);
      }

      // 2. Verify SHA-256 against the PINNED hash inside this script BEFORE compiling or instantiating
      const hashBuf = await crypto.subtle.digest("SHA-256", buf);
      const liveSha =
        "sha256:" +
        Array.from(new Uint8Array(hashBuf))
          .map((b) => b.toString(16).padStart(2, "0"))
          .join("");

      const expectedSha = this.expectedSha256;
      if (liveSha !== expectedSha) {
        throw new Error("Kernel SHA-256 mismatch against pinned digest");
      }

      // 3. Cross-check receipt.json verdict, hash, and proven law count (default 0, never fake 5!)
      const receiptSha = typeof receipt?.wasm?.sha256 === "string" ? receipt.wasm.sha256.toLowerCase() : "";
      if (receiptSha !== liveSha) {
        throw new Error("Receipt SHA-256 does not match verified kernel");
      }
      if (receipt?.verdict !== "pass") {
        throw new Error("Receipt verdict is not pass");
      }
      const provenLaws = Array.isArray(receipt?.laws)
        ? receipt.laws.filter((l) => String(l?.status || "").toLowerCase().startsWith("proven")).length
        : 0;
      if (provenLaws === 0) {
        throw new Error("Receipt lists 0 proven formal laws");
      }

      // 4. Compile & inspect imports/exports BEFORE instantiation (enforce 0 imports explicitly)
      const mod = await WebAssembly.compile(buf);
      const imports = WebAssembly.Module.imports(mod);
      if (imports.length !== 0) {
        throw new Error(`Kernel declares ${imports.length} imports (0 required)`);
      }
      const exportNames = new Set(WebAssembly.Module.exports(mod).map((e) => e.name));
      for (const reqExp of REQUIRED_EXPORTS) {
        if (!exportNames.has(reqExp)) {
          throw new Error(`Missing required WASM export: ${reqExp}`);
        }
      }

      // 5. Safe to instantiate with empty import object
      const instance = await WebAssembly.instantiate(mod, {});
      this._wasm = instance.exports;
      this._meta = {
        bytes: buf.byteLength,
        liveSha,
        importsCount: imports.length,
        provenLaws,
        totalLaws: Array.isArray(receipt?.laws) ? receipt.laws.length : 0,
      };
      this.render();
    } catch (err) {
      // Never pass raw exception markup to innerHTML; show safe plain text via textContent
      const safeMsg = err instanceof Error && err.message ? err.message : "Verification unavailable";
      this.renderFailure(safeMsg);
    }
  }

  render() {
    if (!this._wasm || !this._meta) {
      this.renderFailure("Verification unavailable");
      return;
    }

    const m = this._meta;
    const style = el("style", { textContent: WIDGET_CSS });

    if (this.mode === "badge") {
      const top = el("div", { className: "top", style: "margin-bottom:4px;" }, [
        el("div", { className: "brand" }, [buildLogoSvg(), el("span", { textContent: "GATE Kernel Hash Verified" })]),
        el("span", { className: "pill", textContent: "PINNED SHA-256 MATCH ✓" }),
      ]);
      const foot = el("div", { className: "foot", style: "margin-top:4px;" }, [
        el("span", {
          textContent: `${m.bytes} B WASM · ${m.importsCount} Imports Verified · ${m.provenLaws}/${m.totalLaws} Receipt Laws · Client-Side Check`,
        }),
        el("span", { textContent: `${m.liveSha.slice(0, 22)}…` }),
      ]);
      const wrap = el("div", { className: "wrap", style: "padding:12px 14px;" }, [top, foot]);
      this.shadowRoot.replaceChildren(style, wrap);
      return;
    }

    // Interactive Sandbox Mode (4 presets + custom input tester!)
    const top = el("div", { className: "top" }, [
      el("div", { className: "brand" }, [buildLogoSvg(), el("span", { textContent: "GATE WASM Interactive Sandbox" })]),
      el("span", { className: "pill", textContent: `${m.bytes} B · Pinned SHA-256 Verified ✓` }),
    ]);

    const presets = [
      { key: "coupon", cls: "atk", text: "200% Coupon Exploit" },
      { key: "margin", cls: "atk", text: "Margin Breach (13%)" },
      { key: "tamper", cls: "atk", text: "Tamper Cart Total" },
      { key: "valid", cls: "ok", text: "Valid B2B Order" },
    ];
    const btnsRow = el("div", { className: "btns" });

    const inputs = {
      s: el("input", { type: "number", value: "1000", step: "1", "aria-label": "Subtotal USD" }),
      t: el("input", { type: "number", value: "100", step: "1", "aria-label": "Tax USD" }),
      d: el("input", { type: "number", value: "150", step: "1", "aria-label": "Discount USD" }),
      tot: el("input", { type: "number", value: "950", step: "1", "aria-label": "Submitted Total USD" }),
      c: el("input", { type: "number", value: "600", step: "1", "aria-label": "Unit Cost USD" }),
      mf: el("input", { type: "number", value: "25", step: "1", "aria-label": "Min Margin %" }),
      md: el("input", { type: "number", value: "20", step: "1", "aria-label": "Max Discount %" }),
    };

    const customGrid = el("div", { className: "custom-grid" }, [
      el("label", { className: "field" }, ["Subtotal ($)", inputs.s]),
      el("label", { className: "field" }, ["Tax ($)", inputs.t]),
      el("label", { className: "field" }, ["Discount ($)", inputs.d]),
      el("label", { className: "field" }, ["Total ($)", inputs.tot]),
      el("label", { className: "field" }, ["Cost ($)", inputs.c]),
      el("label", { className: "field" }, ["Margin Floor %", inputs.mf]),
      el("label", { className: "field" }, ["Max Disc %", inputs.md]),
    ]);

    const runCustomBtn = el("button", { type: "button", textContent: "Test Custom Values" });
    btnsRow.appendChild(runCustomBtn);

    const out = el("div", { className: "out" });
    const foot = el("div", { className: "foot" }, [
      el("span", {
        textContent: `Client-side WASM sandbox · ${m.importsCount} Imports Verified · ${m.provenLaws}/${m.totalLaws} Receipt Laws`,
      }),
      el("span", { textContent: `${m.liveSha.slice(0, 22)}…` }),
    ]);

    const evaluateInputs = (label, vals) => {
      // Explicit non-negative host validation before BigInt ABI boundary
      const nums = [vals.s, vals.t, vals.d, vals.tot, vals.c, vals.mf, vals.md];
      if (nums.some((n) => !Number.isFinite(n) || n < 0)) {
        out.replaceChildren(
          el("div", { className: "out-title deny", textContent: `✕ DENY — ${label} (Negative or invalid input rejected at boundary)` }),
          el("div", { className: "out-sub", textContent: "All monetary & percentage inputs must be finite non-negative integers." })
        );
        return;
      }

      const s = BigInt(Math.round(vals.s * 100));
      const t = BigInt(Math.round(vals.t * 100));
      const d = BigInt(Math.round(vals.d * 100));
      const tot = BigInt(Math.round(vals.tot * 100));
      const c = BigInt(Math.round(vals.c * 100));
      const mf = BigInt(Math.round(vals.mf));
      const md = BigInt(Math.round(vals.md));

      const t0 = performance.now();
      const eq = this._wasm.verifyEquilibrium(s, t, d, tot) === 1;
      const mfTotal = this._wasm.verifyMarginFloor(c, tot, mf) === 1;
      const netRev = s >= d ? s - d : 0n;
      const mfPreTax = this._wasm.verifyMarginFloor(c, netRev, mf) === 1;
      const dc = this._wasm.verifyDiscountCap(s, d, md) === 1;
      const okKernel = this._wasm.gateOrder(s, t, d, tot, c, mf, md) === 1;
      const okStrict = okKernel && mfPreTax;
      const dt = (performance.now() - t0).toFixed(3);

      const title = el("div", {
        className: `out-title ${okStrict ? "pass" : "deny"}`,
        textContent: `${okStrict ? "✓ PERMIT" : "✕ DENY"} — ${label} (${dt} ms)`,
      });
      const line1 = el("div", {
        textContent: `Equilibrium: ${eq ? "PASS" : "FAIL"} · Pre-Tax Margin: ${mfPreTax ? "PASS" : "FAIL"} · Discount Cap: ${dc ? "PASS" : "FAIL"}`,
      });
      const notes = [];
      if (okKernel && !mfPreTax) {
        notes.push("Note: v1.0 gateOrder checked margin on tax-inclusive total (PASS), while strict pre-tax net-revenue margin check returned FAIL.");
      }
      const children = [title, line1];
      if (notes.length) children.push(el("div", { className: "out-sub", textContent: notes.join(" ") }));
      out.replaceChildren(...children);
    };

    const presetData = {
      coupon: { label: "200% Stackable Coupon", s: 1000, t: 100, d: 2000, tot: 0, c: 600, mf: 25, md: 20 },
      margin: { label: "Margin Breach ($100 cost -> $115)", s: 115, t: 0, d: 0, tot: 115, c: 100, mf: 25, md: 20 },
      tamper: { label: "Tampered Total ($1,000 -> $500)", s: 1000, t: 100, d: 100, tot: 500, c: 600, mf: 25, md: 20 },
      valid: { label: "Valid Net-30 B2B Order (15% off)", s: 1000, t: 100, d: 150, tot: 950, c: 600, mf: 25, md: 20 },
    };

    for (const p of presets) {
      const b = el("button", { type: "button", className: p.cls, textContent: p.text });
      b.addEventListener("click", () => {
        const d = presetData[p.key];
        inputs.s.value = String(d.s);
        inputs.t.value = String(d.t);
        inputs.d.value = String(d.d);
        inputs.tot.value = String(d.tot);
        inputs.c.value = String(d.c);
        inputs.mf.value = String(d.mf);
        inputs.md.value = String(d.md);
        evaluateInputs(d.label, d);
      });
      btnsRow.insertBefore(b, runCustomBtn);
    }

    runCustomBtn.addEventListener("click", () => {
      evaluateInputs("Custom Test Case", {
        s: Number(inputs.s.value),
        t: Number(inputs.t.value),
        d: Number(inputs.d.value),
        tot: Number(inputs.tot.value),
        c: Number(inputs.c.value),
        mf: Number(inputs.mf.value),
        md: Number(inputs.md.value),
      });
    });

    const wrap = el("div", { className: "wrap" }, [top, btnsRow, customGrid, out, foot]);
    this.shadowRoot.replaceChildren(style, wrap);
    evaluateInputs(presetData.margin.label, presetData.margin);
  }
}

if (!customElements.get("onlyos-gate-widget")) {
  customElements.define("onlyos-gate-widget", OnlyOsGateWidget);
}
