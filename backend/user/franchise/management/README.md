# DFM Franchise Management Foundation

This module extends the existing franchise onboarding and Level 1 home-ground selection. It is an additive domain foundation; it does not replace identity, colours, logo approval, postcode classification or launch enforcement.

## Domains
- rank_levels: versionable rank definitions, experience totals and unlock resolution.
- stadiums: capacity, condition and rank/facility-gated upgrades.
- staff: roles, contracts, skill ratings and annual payroll.
- facilities: facility categories, condition, maintenance and upgrade eligibility.
- assets: asset register, acquisition, residual value and straight-line book value.
- finance: AUD ledger calculations and operating-cost aggregation.

## Important implementation boundaries
- Pure domain calculations live here. Authenticated persistence must be added through owner-scoped server-side operations and database constraints.
- Client input is never authoritative for rank, balances, costs, staff payroll or upgrade eligibility.
- All money is integer minor units in AUD; display formatting belongs in the UI.
- The initial rank definitions are proposed game configuration, not final balancing.
- The existing Level 1 — Grassroot Start-up Club remains the starting rank and starter ground.
- No paid services, external APIs, provider secrets or new domains are required.
- SQL source files are migration drafts only. They have not been applied to Supabase.
