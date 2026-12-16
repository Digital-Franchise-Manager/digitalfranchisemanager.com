# DFM franchise module

## Franchise onboarding
Verified email and completed personal profile are required before onboarding. SMS MFA is optional and requires a configured Supabase Phone MFA provider; set VITE_SMS_MFA_ENABLED=true only after that configuration is tested. Existing verified factors are never silently bypassed. No authenticator-app enrollment is offered.

Franchise identity and colours are saved as owner-restricted drafts. Logo design remains fail-closed until the protected same-origin API and approved bindings are enabled. Never put service credentials in VITE_* variables. Existing onboarding, logo approval and home-ground launch enforcement must remain intact.

## Franchise HQ gameplay
The launched franchise enters Franchise HQ with three precincts:
- Football Field: Classic Mode, Draft Mode and field/stadium development.
- Clubhouse: finance, staff, facilities and commercial assets.
- Carpark: parking upgrades and team/fan transport.

The full product model, ranks, facility roles, commercial income model, separation of competition engines and security boundaries are documented in ../../docs/architecture/dfm-franchise-gameplay.md.

The first gameplay foundation adds a shared franchise rank/XP model, a single inventory for stadium infrastructure, facilities, commercial assets and transport, AUD integer-cent accounting, rank/prerequisite-gated purchases and upgrades, construction states, a financial ledger, role-based staff hiring/dismissal and idempotent weekly finance settlement including staff payroll. Facilities have identical roles and benefits in Classic and Draft. Facilities never change real NRL player performance or fantasy scoring. Commercial assets produce income and operating expenses; they do not provide competition advantages.

## Supabase source layout
The new source migration is database/supabase/sql/franchise/franchise_hq_gameplay.sql. It is source only and has not been applied to either hosted Supabase project. Apply to the isolated preview project first only after separate explicit approval, run security/performance checks and verify owner isolation before considering production. Existing franchise records are preserved; progress rows are inserted only when absent.

The initial balancing defaults include $100,000.00 AUD starting funds, purchase prices, weekly asset income, operating expenses and construction durations. These values must be reviewed during game balancing. No new paid services, domains or subscriptions are required.

## Delivery boundaries
The first release establishes the Franchise HQ management foundation and navigation. Classic and Draft competition engines, advanced staff contracts/skills/performance progression, live NRL data feeds, automated competition-event XP awarding, 3D stadium construction and scheduled finance operations remain separate integration stages. The current UI clearly identifies competition functions that are not yet connected; it does not fabricate fixtures or scoring.
