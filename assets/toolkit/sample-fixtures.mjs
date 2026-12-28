/**
 * Realistic B2B Sample Catalog & Order Fixtures for `gate init`, `gate doctor`, `gate replay`, and `gate dev`.
 * Covers: healthy B2B orders, EU multi-rate VAT-inclusive baskets, freight isolation, missing $0 COGS,
 * the reviewer's $1,000 + $100 tax + $800 cost trap, 200% stacked coupons, $65k dual CFO approval, and hazmat blocks.
 */

export const SAMPLE_CATALOG_CSV = `sku,name,category,unit_price_usd,unit_cost_usd,cost_updated_at
RELAY-IP67,IP67 Solar Mesh Relay,hardware,240.00,142.00,2026-12-01
SOLAR-NODE-40W,40W Field Solar Panel,hardware,180.00,104.00,2026-11-20
POE-INJECTOR-24V,Industrial PoE Injector,accessories,48.00,0.00,2026-10-01
MOUNT-POLE-SS,Stainless Mast Bracket,accessories,35.00,0.00,2026-08-15
EDGE-GATEWAY-PRO,Enterprise Edge Router,hardware,890.00,520.00,2026-12-10
LEGACY-CABLE-5M,Shielded Ethernet 5m,accessories,19.00,22.00,2025-04-01
HAZMAT-LITHIUM-BULK,Bulk LiFePO4 Pallet,battery,1200.00,720.00,2026-12-01
`;

export const SAMPLE_REPLAY_ORDERS = [
  {
    id: "ORD-1001",
    label: "Healthy Net-30 B2B Order (15% off)",
    tax_mode: "exclusive",
    subtotal_cents: 100000,
    tax_cents: 10000,
    discount_cents: 15000,
    freight_cents: 4500,
    total_cents: 99500, // 950 product + 45 freight
    cost_cents: 60000,
    payment_terms: "NET-30",
  },
  {
    id: "ORD-1002",
    label: "EU Multi-Rate VAT-Inclusive Basket (19% + 7% + Freight)",
    tax_mode: "inclusive",
    freight_cents: 1900,
    freight_vat_rate_pct: 19,
    discount_cents: 5000, // €50 gross promo
    lines: [
      { sku: "RELAY-IP67", qty: 2, unit_price_cents: 23800, vat_rate_pct: 19, unit_cost_cents: 11500 },
      { sku: "MANUAL-PRINT", qty: 2, unit_price_cents: 2140, vat_rate_pct: 7, unit_cost_cents: 600 },
    ],
  },
  {
    id: "ORD-1003",
    label: "Tax-Inflated Margin Trap ($1,000 + $100 tax, $800 cost -> 20% pre-tax)",
    tax_mode: "exclusive",
    subtotal_cents: 100000,
    tax_cents: 10000,
    discount_cents: 0,
    total_cents: 110000,
    cost_cents: 80000,
  },
  {
    id: "ORD-1004",
    label: "200% Stacked AI Coupon Exploit",
    tax_mode: "exclusive",
    subtotal_cents: 100000,
    tax_cents: 10000,
    discount_cents: 200000,
    total_cents: 0,
    cost_cents: 60000,
  },
  {
    id: "ORD-1005",
    label: "Missing COGS SKU (Uses Safe Fallback Ratio)",
    tax_mode: "exclusive",
    lines: [
      { sku: "POE-INJECTOR-24V", qty: 10, unit_price_cents: 4800, vat_rate_pct: 10, unit_cost_cents: 0 },
    ],
  },
  {
    id: "ORD-1006",
    label: "Enterprise $64,000 PO -> Dual CFO Approval Escalation",
    tax_mode: "exclusive",
    subtotal_cents: 6000000,
    tax_cents: 600000,
    discount_cents: 200000,
    total_cents: 6400000,
    cost_cents: 3200000,
    payment_terms: "NET-60",
    customer_open_balance_usd: 15000,
    customer_credit_limit_usd: 100000,
  },
  {
    id: "ORD-1007",
    label: "Blocked Hazmat Bulk SKU",
    tax_mode: "exclusive",
    lines: [
      { sku: "HAZMAT-LITHIUM-BULK", qty: 1, unit_price_cents: 120000, vat_rate_pct: 10, unit_cost_cents: 72000 },
    ],
  },
  {
    id: "ORD-1008",
    label: "Net-60 Credit Ceiling Exceeded ($95k open + $15k order > $100k limit)",
    tax_mode: "exclusive",
    subtotal_cents: 1500000,
    tax_cents: 150000,
    discount_cents: 0,
    total_cents: 1650000,
    cost_cents: 800000,
    payment_terms: "NET-60",
    customer_open_balance_usd: 95000,
    customer_credit_limit_usd: 100000,
  },
];
