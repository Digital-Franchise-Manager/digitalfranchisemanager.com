# DFM Franchise Management Architecture

Status: implementation foundation on feature branch; Supabase SQL remains an unapplied source draft.

## Existing foundation retained
- Franchise identity, colours and logo approval remain in backend/user/franchise.
- Home-ground onboarding remains the Level 1 — Grassroot Start-up Club entry point.
- Existing launch checks remain authoritative and are not weakened by this module.

## Domain boundaries
- Rank levels: experience ledger, rank thresholds and unlock resolution.
- Stadiums: capacity, condition and rank/facility-gated upgrades.
- Staff: role, contract, skill and payroll.
- Facilities: type, condition, maintenance and benefits.
- Assets: register, acquisition cost, useful life, residual value and straight-line book value.
- Finance: append-only transaction concepts, AUD integer minor units, cash balance and operating-cost aggregation.

## Data ownership and security
Every mutable record is scoped to the owning franchise. Production persistence must use server-side authenticated operations, owner checks, RLS and transaction-level validation. Client calculations are previews only. Ledger writes require idempotency keys and immutable audit history. Rank changes must be derived from verified experience events, never accepted as a client-supplied level.

## Proposed initial rank configuration
1. Level 1 — Grassroot Start-up Club: 0 XP.
2. Level 2 — Community Club: 1,000 XP.
3. Level 3 — Established Club: 3,000 XP.
4. Level 4 — Regional Club: 6,500 XP.
5. Level 5 — Elite Club: 12,000 XP.

These thresholds and unlocks are initial balancing proposals and must be reviewed before gameplay activation.

## Financial conventions
- AUD only.
- Store currency in integer minor units (cents).
- Store transaction timestamps in UTC.
- Distinguish operating expenses from capital purchases.
- Asset depreciation is a book-value calculation, not a claim of market value.
- No external paid accounting service is required.

## Deployment boundary
The SQL under database/supabase/sql/franchise is source-only. Do not apply to any hosted Supabase environment without a separate explicit approval. No production deployment or Cloudflare configuration is part of this change.
