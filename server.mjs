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
const WASM_PATH = path.join(__dirname, "assets", "onlyos_margin_gate.wasm");
const DEFAULT_PRIV_KEY_PATH = "C:\\pir-main\\medusa-custom\\.onlyos-keys\\issuer-private.pem";
const PDF_COOKIE_NAME = "onlyos_pdf_auth";
const PDF_COOKIE_TTL_SEC = 30 * 24 * 60 * 60; // 30 days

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

const PDF_COOKIE_SECRET = (() => {
  if (process.env.ONLYOS_PDF_COOKIE_SECRET) return process.env.ONLYOS_PDF_COOKIE_SECRET;
  const pem = loadPrivateKeyPem();
  if (pem) {
    return crypto.createHash("sha256").update("onlyos-pdf-gate-v1|" + pem).digest("hex");
  }
  return crypto.createHash("sha256").update("onlyos-pdf-gate-dev|" + __dirname).digest("hex");
})();

function signPdfCookieValue(email) {
  const payload = Buffer.from(
    JSON.stringify({
      email: String(email || "").trim().toLowerCase(),
      exp: Math.floor(Date.now() / 1000) + PDF_COOKIE_TTL_SEC,
      v: 1,
    }),
    "utf8"
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", PDF_COOKIE_SECRET).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

function buildPdfSetCookieHeader(email) {
  const val = signPdfCookieValue(email);
  const parts = [
    `${PDF_COOKIE_NAME}=${val}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${PDF_COOKIE_TTL_SEC}`,
  ];
  if (IS_PROD) parts.push("Secure");
  return parts.join("; ");
}

function parseCookies(header) {
  const out = {};
  if (!header) return out;
  for (const part of String(header).split(";")) {
    const idx = part.indexOf("=");
    if (idx < 0) continue;
    out[part.slice(0, idx).trim()] = part.slice(idx + 1).trim();
  }
  return out;
}

function verifyPdfCookie(req) {
  try {
    const cookies = parseCookies(req.headers.cookie);
    const raw = cookies[PDF_COOKIE_NAME];
    if (!raw || !raw.includes(".")) return null;
    const [payload, sig] = raw.split(".");
    if (!payload || !sig) return null;
    const expected = crypto.createHmac("sha256", PDF_COOKIE_SECRET).update(payload).digest("base64url");
    const a = Buffer.from(sig, "utf8");
    const b = Buffer.from(expected, "utf8");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!decoded?.email || !decoded?.exp || decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return decoded;
  } catch {
    return null;
  }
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

function sendJson(res, status, obj, extraHeaders = {}) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, x-only-license",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    ...extraHeaders,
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

    // Issue HttpOnly server-verified PDF unlock cookie on verified OTP flows
    if (
      resp.status === 200 &&
      (subPath === "leads/pdf" || subPath === "auth/verify-code" || subPath === "checkout")
    ) {
      try {
        const parsed = JSON.parse(buf.toString("utf8"));
        const verifiedEmail =
          parsed?.lead?.email ||
          parsed?.email ||
          parsed?.license?.contact_email ||
          "";
        if (parsed?.ok && parsed?.session_token && verifiedEmail) {
          outHeaders["Set-Cookie"] = buildPdfSetCookieHeader(verifiedEmail);
        }
      } catch {
        // non-JSON response
      }
    }

    res.writeHead(resp.status, outHeaders);
    res.end(buf);
    return true;
  } catch (err) {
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
      pdf_otp_gate: true,
      ts: new Date().toISOString(),
    });
  }

  if (req.method === "GET" && urlPath === "/api/pdf-auth-status") {
    const auth = verifyPdfCookie(req);
    return sendJson(
      res,
      200,
      {
        ok: true,
        unlocked: Boolean(auth),
        email: auth?.email || null,
      },
      { "Cache-Control": "private, no-store" }
    );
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

  // Server-side Verified 14-Day Pilot Ed25519 Key Minter (enforces real MX + 6-digit email OTP in Medusa)
  if (req.method === "POST" && urlPath === "/api/mint-pilot") {
    try {
      const raw = await readRawBody(req);
      const body = raw ? JSON.parse(raw) : {};
      const company = String(body.company || "").trim();
      const email = String(body.email || "").trim().toLowerCase();
      const otpCode = String(body.otp_code || "").trim();

      if (company.length < 2 || company.length > 80) {
        return sendJson(res, 400, { ok: false, error: "Please enter a valid company or agency name." });
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        return sendJson(res, 400, { ok: false, error: "Please enter a valid work email address." });
      }
      const domain = email.split("@")[1] || "";
      if (DISPOSABLE_DOMAINS.has(domain)) {
        return sendJson(res, 400, { ok: false, error: "Disposable email addresses cannot generate a GATE license." });
      }

      const fwdHeaders = { "Content-Type": "application/json" };
      if (req.headers["authorization"]) {
        fwdHeaders["authorization"] = String(req.headers["authorization"]);
      }

      const medusaResp = await fetch(`${MEDUSA_BACKEND_URL}/onlyos-commerce/checkout`, {
        method: "POST",
        headers: fwdHeaders,
        body: JSON.stringify({
          tier: "PILOT_14D",
          company,
          email,
          ...(otpCode ? { otp_code: otpCode } : {}),
          ...(body.session_token ? { session_token: body.session_token } : {}),
        }),
      });
      const mData = await medusaResp.json().catch(() => ({ ok: false, error: "Invalid backend response" }));

      if (!medusaResp.ok || !mData?.ok || !mData?.license?.license_key) {
        return sendJson(res, medusaResp.status || 400, mData);
      }

      const lic = mData.license;
      const extraHeaders = mData.session_token
        ? { "Set-Cookie": buildPdfSetCookieHeader(email) }
        : {};
      return sendJson(
        res,
        200,
        {
          ok: true,
          synced_medusa: true,
          already_active: Boolean(mData.already_active),
          email_emailed: Boolean(mData.email_emailed),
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
        },
        extraHeaders
      );
    } catch (err) {
      return sendJson(res, 503, {
        ok: false,
        error: `Verification service unavailable: ${err?.message || "offline"}`,
      });
    }
  }

  // Gate .clvr source behind My GATE login (/api/commerce/download/clvr-source)
  if (urlPath === "/assets/onlyos_margin_gate.clvr") {
    return sendJson(res, 401, {
      ok: false,
      error: "Sign in to My GATE (https://gate.only.institute/dashboard.html) to view or download the .clvr formal law source.",
    });
  }

  // HARD SERVER GATE: ALL /docs/*.pdf require a 6-digit OTP verified HttpOnly cookie
  if (urlPath.startsWith("/docs/") && urlPath.toLowerCase().endsWith(".pdf")) {
    const auth = verifyPdfCookie(req);
    const filename = path.basename(urlPath);
    if (!auth) {
      const accept = String(req.headers.accept || "").toLowerCase();
      const fetchMode = String(req.headers["sec-fetch-mode"] || "").toLowerCase();
      const fetchDest = String(req.headers["sec-fetch-dest"] || "").toLowerCase();
      const isBrowserNav =
        accept.includes("text/html") || fetchMode === "navigate" || fetchDest === "document";

      if (isBrowserNav) {
        res.writeHead(302, {
          Location: `/docs.html?tab=whitepapers&unlock=${encodeURIComponent(filename)}`,
          "Cache-Control": "no-store",
        });
        res.end();
        return;
      }

      return sendJson(
        res,
        401,
        {
          ok: false,
          requires_email_verification: true,
          document: filename,
          unlock_url: `https://gate.only.institute/docs.html?tab=whitepapers&unlock=${encodeURIComponent(filename)}`,
          error:
            "6-digit work email verification is required before downloading ONLY PDF reports. Open unlock_url to verify your inbox.",
        },
        { "Cache-Control": "no-store" }
      );
    }
  }

  const rel = urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, "");
  const filePath = path.resolve(__dirname, rel);
  if (!filePath.startsWith(__dirname) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("Not found");
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  const isPdf = ext === ".pdf";
  const isImmutableAsset = [".wasm", ".png", ".svg"].includes(ext);
  const cacheControl = isPdf
    ? "private, no-store"
    : IS_PROD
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
