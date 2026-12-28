import crypto from "node:crypto";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8782);
const HOST = process.env.HOST || "0.0.0.0";
const IS_PROD = process.env.NODE_ENV === "production";
const MEDUSA_BACKEND_URL = (process.env.MEDUSA_BACKEND_URL || "http://127.0.0.1:9000").replace(/\/+$/, "");
const LEADS_LOG = path.join(__dirname, "pilot-leads.jsonl");
const PDF_LEADS_LOG = path.join(__dirname, "pdf-leads.jsonl");
const WASM_PATH = path.join(__dirname, "assets", "onlyos_margin_gate.wasm");
const DEFAULT_PRIV_KEY_PATH = "C:\\pir-main\\medusa-custom\\.onlyos-keys\\issuer-private.pem";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".wasm": "application/wasm",
  ".pdf": "application/pdf",
  ".md": "text/markdown; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".clvr": "text/plain; charset=utf-8",
};

const DISPOSABLE_DOMAINS = new Set([
  "mailinator.com",
  "guerrillamail.com",
  "tempmail.com",
  "10minutemail.com",
  "yopmail.com",
]);

function loadPrivateKeyPem() {
  if (process.env.ONLYOS_ISSUER_PRIVATE_KEY) {
    return process.env.ONLYOS_ISSUER_PRIVATE_KEY.replace(/\\n/g, "\n");
  }
  const keyPath = process.env.ONLYOS_ISSUER_KEY_PATH || DEFAULT_PRIV_KEY_PATH;
  if (fs.existsSync(keyPath)) {
    return fs.readFileSync(keyPath, "utf8");
  }
  return null;
}

function getWasmSha256() {
  const buf = fs.readFileSync(WASM_PATH);
  return "sha256:" + crypto.createHash("sha256").update(buf).digest("hex");
}

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 262_144) reject(new Error("Body too large"));
    });
    req.on("end", () => resolve(raw));
    req.on("error", reject);
  });
}

function sendJson(res, status, obj) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  });
  res.end(JSON.stringify(obj));
}

async function proxyToMedusa(req, res, subPathWithQuery) {
  const targetUrl = `${MEDUSA_BACKEND_URL}/onlyos-commerce/${subPathWithQuery}`;
  const subPath = subPathWithQuery.split("?")[0];
  const rawBody = req.method === "POST" || req.method === "PATCH" || req.method === "PUT" ? await readRawBody(req) : undefined;
  const forwardHeaders = {
    "Content-Type": req.headers["content-type"] || "application/json",
  };
  if (req.headers["stripe-signature"]) {
    forwardHeaders["stripe-signature"] = String(req.headers["stripe-signature"]);
  }
  if (req.headers["authorization"]) {
    forwardHeaders["authorization"] = String(req.headers["authorization"]);
  }
  if (req.headers["x-only-license"]) {
    forwardHeaders["x-only-license"] = String(req.headers["x-only-license"]);
  }
  if (req.headers["x-forwarded-for"]) {
    forwardHeaders["x-forwarded-for"] = String(req.headers["x-forwarded-for"]);
  }
  try {
    const resp = await fetch(targetUrl, {
      method: req.method,
      headers: forwardHeaders,
      body: rawBody || undefined,
    });
    const buf = Buffer.from(await resp.arrayBuffer());
    const outHeaders = {
      "Content-Type": resp.headers.get("content-type") || "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Content-Length": String(buf.length),
    };
    const disp = resp.headers.get("content-disposition");
    if (disp) outHeaders["Content-Disposition"] = disp;
    res.writeHead(resp.status, outHeaders);
    res.end(buf);
    return true;
  } catch (err) {
    // Graceful local fallback for PDF leads if Medusa is restarting
    if (subPath === "leads/pdf" && req.method === "POST") {
      try {
        const body = JSON.parse(rawBody || "{}");
        const email = String(body.email || "").trim().toLowerCase();
        const name = String(body.name || "").trim();
        const company = String(body.company || "").trim();
        const stack = String(body.stack || "MedusaJS v2").trim();
        const document = String(body.document || "Capabilities Brief").trim();
        if (!name || !email || !company) {
          return sendJson(res, 400, { ok: false, error: "Name, work email, and company are required." });
        }
        const entry = {
          ts: new Date().toISOString(),
          name,
          email,
          company,
          stack,
          document,
          note: "queued_local_medusa_offline",
        };
        fs.appendFileSync(PDF_LEADS_LOG, JSON.stringify(entry) + "\n", "utf8");
        const token =
          "only_pdf_" +
          crypto.createHash("sha256").update(`${email}|${Date.now()}`).digest("hex").slice(0, 28);
        return sendJson(res, 200, {
          ok: true,
          unlocked_all: true,
          unlock_token: token,
          lead: entry,
        });
      } catch {
        return sendJson(res, 400, { ok: false, error: "Invalid request" });
      }
    }
    return sendJson(res, 503, {
      ok: false,
      error: `Medusa backend (${MEDUSA_BACKEND_URL}) unreachable: ${err?.message || "offline"}`,
    });
  }
}

const server = http.createServer(async (req, res) => {
  const fullUrl = req.url || "/";
  const qIdx = fullUrl.indexOf("?");
  const urlPath = qIdx >= 0 ? fullUrl.slice(0, qIdx) : fullUrl;
  const queryString = qIdx >= 0 ? fullUrl.slice(qIdx) : "";

  if (req.method === "GET" && urlPath === "/healthz") {
    return sendJson(res, 200, {
      ok: true,
      service: "only-verify-storefront",
      medusa_configured: Boolean(MEDUSA_BACKEND_URL),
      ts: new Date().toISOString(),
    });
  }

  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, x-only-license, stripe-signature",
      "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    });
    res.end();
    return;
  }

  // Proxy /api/commerce/* -> MedusaJS v2 backend /onlyos-commerce/*
  if (urlPath.startsWith("/api/commerce/")) {
    const subPath = urlPath.slice("/api/commerce/".length) + queryString;
    await proxyToMedusa(req, res, subPath);
    return;
  }

  // Server-side Online 14-Day Pilot Ed25519 Key Minter (also syncs to Medusa when online)
  if (req.method === "POST" && urlPath === "/api/mint-pilot") {
    try {
      const raw = await readRawBody(req);
      const body = raw ? JSON.parse(raw) : {};
      const company = String(body.company || "").trim();
      const email = String(body.email || "").trim().toLowerCase();

      if (company.length < 2 || company.length > 80) {
        return sendJson(res, 400, { ok: false, error: "Please enter a valid company or agency name." });
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        return sendJson(res, 400, { ok: false, error: "Please enter a valid work email address." });
      }
      const domain = email.split("@")[1] || "";
      if (DISPOSABLE_DOMAINS.has(domain)) {
        return sendJson(res, 400, { ok: false, error: "Please use a work or agency email address." });
      }

      // Try Medusa backend first so pilot licenses appear in Medusa Admin + Orders + CRM!
      try {
        const medusaResp = await fetch(`${MEDUSA_BACKEND_URL}/onlyos-commerce/checkout`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tier: "PILOT_14D", company, email }),
        });
        if (medusaResp.ok) {
          const mData = await medusaResp.json();
          if (mData?.ok && mData?.license?.license_key) {
            const lic = mData.license;
            return sendJson(res, 200, {
              ok: true,
              synced_medusa: true,
              session_token: mData.session_token || undefined,
              token: lic.license_key,
              payload: {
                v: 1,
                license_id: lic.id,
                licensee: lic.company,
                tier: lic.tier,
                max_tenants: lic.max_tenants,
                bound_wasm_sha256: lic.bound_wasm_sha256,
                issued_at: lic.issued_at,
                expires_at: lic.expires_at,
              },
            });
          }
        }
      } catch {
        // Fallback to local signing below if Medusa is offline
      }

      const privPem = loadPrivateKeyPem();
      if (!privPem) {
        return sendJson(res, 503, {
          ok: false,
          error: "Issuer signing key not configured on server.",
        });
      }

      const issuedAt = new Date();
      const expiresAt = new Date(issuedAt.getTime() + 14 * 86400 * 1000);
      const payload = {
        v: 1,
        license_id: `LIC-PIL-${Date.now().toString(36).toUpperCase()}`,
        licensee: company,
        tier: "PILOT_14D",
        max_tenants: 3,
        features: [
          "wasm_formal_gate",
          "rfq_intake",
          "erp_drift",
          "mcp_endpoint",
          "cfo_firewall",
          "auditor_packet",
        ],
        bound_wasm_sha256: getWasmSha256(),
        issued_at: issuedAt.toISOString(),
        expires_at: expiresAt.toISOString(),
      };

      const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
      const sig = crypto.sign(null, Buffer.from(payloadB64, "utf8"), privPem);
      const token = `onlyos_lic_${payloadB64}.${sig.toString("base64url")}`;

      const leadLine = JSON.stringify({
        ts: issuedAt.toISOString(),
        company,
        email,
        license_id: payload.license_id,
        tier: payload.tier,
      });
      fs.appendFileSync(LEADS_LOG, leadLine + "\n", "utf8");

      return sendJson(res, 200, { ok: true, token, payload });
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err?.message || "Minting failed" });
    }
  }

  // Gate .clvr source behind My GATE login (/api/commerce/download/clvr-source)
  if (urlPath === "/assets/onlyos_margin_gate.clvr") {
    return sendJson(res, 401, {
      ok: false,
      error: "Sign in to My GATE (https://gate.only.institute/dashboard.html) to view or download the .clvr formal law source.",
    });
  }

  const rel = urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, "");
  const filePath = path.resolve(__dirname, rel);
  if (!filePath.startsWith(__dirname) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("Not found");
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  const isImmutableAsset = [".wasm", ".png", ".svg", ".pdf"].includes(ext);
  const cacheControl = IS_PROD
    ? isImmutableAsset
      ? "public, max-age=86400"
      : "public, max-age=300, must-revalidate"
    : "no-cache";

  res.writeHead(200, {
    "Content-Type": MIME[ext] || "text/plain",
    "Access-Control-Allow-Origin": "*",
    "Cache-Control": cacheControl,
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Frame-Options": "SAMEORIGIN",
  });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, HOST, () => {
  console.log(`ONLY WASM Storefront running at http://${HOST}:${PORT}/ -> Medusa: ${MEDUSA_BACKEND_URL}`);
});
