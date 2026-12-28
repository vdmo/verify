/**
 * GATE by ONLY — COGS / Unit-Cost Data Hygiene Scanner & Fallback Resolver
 *
 * Solves the #1 Day-1 blocker in B2B commerce rollouts: incomplete or stale SKU unit costs.
 * - Scans CSV / JSON / Medusa / Vendure catalogs to score COGS completeness before turning on enforce mode.
 * - Resolves missing or stale SKU costs deterministically using a CFO-approved fallback policy
 *   ("fallback_ratio" | "escalate_cfo" | "halt") so valid orders never false-block during onboarding.
 */

export function parseCsvRecords(csvText) {
  const lines = String(csvText || "")
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"));
  if (lines.length < 2) return [];
  const headers = lines[0].split(",").map((h) => h.trim().toLowerCase().replace(/[^a-z0-9_]+/g, "_"));
  return lines.slice(1).map((line) => {
    const cols = line.split(",").map((c) => c.trim());
    const obj = {};
    headers.forEach((h, i) => {
      obj[h] = cols[i] ?? "";
    });
    return obj;
  });
}

function toCentsFlexible(row, centsKeys, usdKeys) {
  for (const k of centsKeys) {
    if (row[k] !== undefined && row[k] !== "") {
      const n = Number(row[k]);
      if (Number.isFinite(n)) return Math.round(n);
    }
  }
  for (const k of usdKeys) {
    if (row[k] !== undefined && row[k] !== "") {
      const n = Number(String(row[k]).replace(/[$,\s]/g, ""));
      if (Number.isFinite(n)) return Math.round(n * 100);
    }
  }
  return 0;
}

/**
 * Audits a product catalog array for COGS completeness, negative margins, and stale cost timestamps.
 */
export function scanCatalogCogs(items, opts = {}) {
  const minMarginPct = Number(opts.min_margin_pct ?? 25);
  const staleDays = Number(opts.stale_days ?? 90);
  const nowMs = Date.now();

  const missingCostSkus = [];
  const negativeMarginSkus = [];
  const belowFloorSkus = [];
  const staleCostSkus = [];
  let validCount = 0;

  for (const raw of items || []) {
    const sku = String(raw.sku || raw.handle || raw.id || "UNKNOWN");
    const category = String(raw.category || "default").toLowerCase();
    const priceCents = toCentsFlexible(
      raw,
      ["unit_price_cents", "price_cents"],
      ["unit_price_usd", "unit_price", "price", "price_usd", "list_price"]
    );
    const costCents = toCentsFlexible(
      raw,
      ["unit_cost_cents", "cost_cents", "cogs_cents"],
      ["unit_cost_usd", "unit_cost", "cost", "cost_usd", "cogs"]
    );

    if (costCents <= 0) {
      missingCostSkus.push({ sku, category, price_cents: priceCents, reason: "missing_or_zero_cost" });
      continue;
    }

    if (raw.cost_updated_at) {
      const ts = Date.parse(String(raw.cost_updated_at));
      if (Number.isFinite(ts) && nowMs - ts > staleDays * 86400 * 1000) {
        staleCostSkus.push({ sku, category, cost_updated_at: raw.cost_updated_at });
      }
    }

    if (priceCents > 0) {
      const marginPct = ((priceCents - costCents) / priceCents) * 100;
      if (costCents > priceCents) {
        negativeMarginSkus.push({ sku, price_cents: priceCents, cost_cents: costCents, margin_pct: Number(marginPct.toFixed(1)) });
      } else if (marginPct < minMarginPct) {
        belowFloorSkus.push({ sku, price_cents: priceCents, cost_cents: costCents, margin_pct: Number(marginPct.toFixed(1)) });
      }
    }
    validCount++;
  }

  const total = (items || []).length;
  const coveragePct = total > 0 ? Number(((validCount / total) * 100).toFixed(1)) : 100;
  const readyForEnforce = missingCostSkus.length === 0 && negativeMarginSkus.length === 0;

  let recommendation = "Catalog COGS data is clean — safe to enable fail-closed ENFORCE mode.";
  if (negativeMarginSkus.length > 0) {
    recommendation = `Fix ${negativeMarginSkus.length} negative-margin SKU(s) before enabling enforce mode.`;
  } else if (missingCostSkus.length > 0) {
    recommendation = `${missingCostSkus.length} SKU(s) have $0 cost (${coveragePct}% coverage). Launch in SHADOW mode or enable fallback_cogs_ratio (e.g., 0.62) + CFO escalation for missing SKUs.`;
  }

  return {
    total_skus: total,
    valid_cost_skus: validCount,
    coverage_pct: coveragePct,
    missing_cost_count: missingCostSkus.length,
    negative_margin_count: negativeMarginSkus.length,
    below_floor_count: belowFloorSkus.length,
    stale_cost_count: staleCostSkus.length,
    ready_for_enforce: readyForEnforce,
    recommendation,
    missing_cost_skus: missingCostSkus.slice(0, 25),
    negative_margin_skus: negativeMarginSkus.slice(0, 25),
    below_floor_skus: belowFloorSkus.slice(0, 25),
    stale_cost_skus: staleCostSkus.slice(0, 25),
  };
}

/**
 * Resolves total order COGS in integer cents, applying the configured missing-COGS fallback policy.
 */
export function resolveOrderCostCents(order, normalized, policy = {}) {
  const cogsPolicy = policy.cogs || {};
  const missingAction = cogsPolicy.missing_cost_action || "fallback_ratio"; // "fallback_ratio" | "escalate_cfo" | "halt"
  const defaultRatio = Math.min(0.99, Math.max(0.05, Number(cogsPolicy.default_cogs_ratio ?? 0.62)));
  const categoryRatios = cogsPolicy.category_ratios || {};

  // Flat order with explicit cost_cents
  if (!Array.isArray(order.lines) || order.lines.length === 0) {
    const rawCost = Math.round(Number(order.cost_cents ?? 0));
    if (rawCost > 0) {
      return {
        cost_cents: rawCost,
        used_fallback: false,
        missing_skus: [],
        action_override: null,
        warnings: [],
      };
    }
    const fallback = Math.round(normalized.subtotal_cents * defaultRatio);
    return {
      cost_cents: fallback,
      used_fallback: true,
      missing_skus: [order.sku || "ORDER_LEVEL"],
      action_override:
        missingAction === "halt"
          ? "HALT"
          : missingAction === "escalate_cfo"
          ? "ESCALATE_CFO"
          : null,
      warnings: [`Missing order cost_cents; applied ${Math.round(defaultRatio * 100)}% fallback (${fallback}¢)`],
    };
  }

  let totalCostCents = 0;
  const missingSkus = [];
  const warnings = [];

  for (const line of order.lines) {
    const qty = Math.max(0, Math.round(Number(line.qty ?? 1)));
    const sku = String(line.sku || "UNKNOWN");
    const cat = String(line.category || "default").toLowerCase();
    const unitCost = Math.round(Number(line.unit_cost_cents ?? 0));

    if (unitCost > 0) {
      totalCostCents += qty * unitCost;
    } else {
      missingSkus.push(sku);
      const ratio = Number(categoryRatios[cat] ?? defaultRatio);
      const unitPrice = Math.max(0, Math.round(Number(line.unit_price_cents ?? 0)));
      const vatRate = Math.max(0, Number(line.vat_rate_pct ?? 0));
      const estNetUnit =
        normalized.tax_mode === "inclusive" && vatRate > 0
          ? Math.round((unitPrice * 100) / (100 + vatRate))
          : unitPrice;
      const estLineCost = Math.round(qty * estNetUnit * ratio);
      totalCostCents += estLineCost;
      warnings.push(`SKU ${sku} missing unit_cost_cents -> estimated via ${Math.round(ratio * 100)}% ratio (${estLineCost}¢)`);
    }
  }

  const actionOverride =
    missingSkus.length === 0
      ? null
      : missingAction === "halt"
      ? "HALT"
      : missingAction === "escalate_cfo"
      ? "ESCALATE_CFO"
      : null;

  return {
    cost_cents: totalCostCents,
    used_fallback: missingSkus.length > 0,
    missing_skus: missingSkus,
    action_override: actionOverride,
    warnings,
  };
}
