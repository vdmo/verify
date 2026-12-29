# ONLY — Hetzner Cloud Production Deployment Guide

Deploy the complete **GATE by ONLY** stack (819B WASM Storefront + MedusaJS v2 Backend + Rust `pe-server` PCHI + Rust `only-core` + PostgreSQL 16 + Automatic HTTPS via Caddy) on a single **Hetzner Cloud CPX22** in Finland or Germany.

---

## 1. Accounts & Login Links You Need

| Service | Purpose | Login URL |
|---|---|---|
| **Hetzner Cloud** | Create Ubuntu 24.04 VPS (CX22: 2 vCPU, 4 GB RAM, Nuremberg or Helsinki) | https://console.hetzner.cloud/ |
| **Cloudflare DNS** *(recommended)* | Point `A` records for `SITE_DOMAIN` & `API_DOMAIN` to your Hetzner IPv4 | https://dash.cloudflare.com/ |
| **Stripe API Keys** | Copy `sk_test_...` (staging) or `sk_live_...` (production) | https://dashboard.stripe.com/apikeys |
| **Stripe Webhooks** | Point webhook to `https://<SITE_DOMAIN>/api/commerce/webhook/stripe` (`checkout.session.completed`, `customer.subscription.deleted`) | https://dashboard.stripe.com/webhooks |
| **GitHub Storefront** | `vdmo/verify` repository | https://github.com/vdmo/verify |
| **GitHub Medusa Backend** | `vdmo/medusa-onlyos` repository | https://github.com/vdmo/medusa-onlyos |

> **Cloudflare SSL Note:** If using Cloudflare orange-cloud proxy, set **SSL/TLS → Overview → Full (strict)** so Caddy's Let's Encrypt certificate works cleanly without redirect loops (or start with DNS-only grey cloud until Caddy issues the cert, then turn orange cloud on).

---

## 2. Provision Hetzner VPS (Ubuntu 24.04)

1. Log in at https://console.hetzner.cloud/ → **New Project** → **Add Server**.
2. Choose **Falkenstein / Nuremberg (DE)** or **Helsinki (FI)** → **Ubuntu 24.04** → **CX22** (2 vCPU, 4 GB RAM).
3. Add your SSH public key → **Create & Buy Now**.
4. Copy the server's **IPv4 address** and add two DNS `A` records at your registrar / Cloudflare:
   - `verify.yourdomain.com` → `<HETZNER_IP>`
   - `api.yourdomain.com` → `<HETZNER_IP>`

---

## 3. One-Time Server Setup (SSH into Hetzner)

```bash
ssh root@<HETZNER_IP>

# Firewall: allow SSH, HTTP, HTTPS
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 443/udp
ufw --force enable

# Install Docker + Docker Compose plugin
curl -fsSL https://get.docker.com | sh

# Create app & secrets directories
mkdir -p /opt/only/keys
chmod 700 /opt/only/keys
```

---

## 4. Upload Your Ed25519 License Signing Key

Either copy your existing `issuer-private.pem` from Windows (`scp`) or generate a fresh production key on the server:

```bash
# Option A: Copy existing local issuer key (run from Windows PowerShell)
scp C:\pir-main\medusa-custom\.onlyos-keys\issuer-private.pem root@<HETZNER_IP>:/opt/only/keys/issuer-private.pem

# Option B: Generate fresh production Ed25519 key directly on Hetzner
openssl genpkey -algorithm ED25519 -out /opt/only/keys/issuer-private.pem
openssl pkey -in /opt/only/keys/issuer-private.pem -pubout -out /opt/only/keys/issuer-public.pem

# Lock permissions
chmod 644 /opt/only/keys/issuer-private.pem
```

*(Note: `chmod 644` inside `700 /opt/only/keys` lets the non-root `node` container user read the mounted read-only secret while keeping the host folder root-only.)*

---

## 5. Clone & Launch Stack

```bash
cd /opt/only
git clone https://github.com/vdmo/verify.git
git clone https://github.com/vdmo/medusa-onlyos.git

cd /opt/only/verify/deploy/hetzner
cp .env.hetzner.example .env
nano .env
```

Fill in `SITE_DOMAIN`, `API_DOMAIN`, `ACME_EMAIL`, `POSTGRES_PASSWORD`, `JWT_SECRET`, `COOKIE_SECRET`, and your `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET`, then launch:

```bash
# Full All-in-One Stack (Caddy + Storefront + MedusaJS v2 + PostgreSQL 16)
docker compose up -d --build

# Check logs & health
docker compose ps
docker compose logs -f caddy storefront medusa
```

*(Want ONLY Storefront live first in 60 seconds without Medusa? Run `docker compose -f docker-compose.storefront.yml up -d --build` instead.)*

---

## 6. First-Time Medusa Admin, WASM Products & Stripe Sync

Once `medusa` is healthy, create your Admin login and sync the 8 ONLY WASM products + `FOUNDER50` coupon into Stripe:

```bash
cd /opt/only/verify/deploy/hetzner

# 1. Create your Medusa Admin login (visit https://<API_DOMAIN>/app)
docker compose exec medusa npx medusa user -e admin@yourdomain.com -p 'CHANGE_ME_STRONG_ADMIN_PW'

# 2. Seed ONLY WASM products into Medusa
docker compose exec medusa npx medusa exec ./src/scripts/seed-wasm-tiers.ts

# 3. Sync paid products & FOUNDER50 50%-off lifetime coupon into Stripe
docker compose exec medusa npx medusa exec ./src/scripts/sync-medusa-to-stripe.ts
```

---

## 7. Updating Later (Zero-Friction Redeploy)

```bash
cd /opt/only/verify && git pull
cd /opt/only/medusa-onlyos && git pull
cd /opt/only/verify/deploy/hetzner && docker compose up -d --build
```
