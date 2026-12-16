# DFM fantasy franchise gameplay architecture

## Product model

DFM combines independent fantasy competition modes with one persistent franchise-management simulation. A franchise owns one identity, one rank and experience record, one economy, one stadium, one facility inventory, one staff organisation and one commercial-asset portfolio. Classic and Draft consume the same franchise facilities and receive identical facility functionality. They do not own duplicate facilities.

The competition engines remain independent: Classic and Draft retain their own roster, ownership, selection, matchup, ladder and award rules. Franchise infrastructure must never modify real NRL player statistics, injury outcomes, fantasy scoring, player ownership or competition results.

## Franchise HQ navigation

- Franchise HQ is the central home.
- Football Field: Classic Mode, Draft Mode and Upgrade Field. The areas surrounding the field provide seating, grandstand and stadium upgrades.
- Clubhouse: Income, Expenditure, Staff, Buy Facilities and Buy Assets.
- Carpark: Upgrade Carpark and Buy Team & Fan Bus.

## Ranks and experience

| Rank | Name | Required XP |
|---|---|---:|
| 1 | Grassroot Start-up Club | 0 |
| 2 | Community Club | 1,000 |
| 3 | Established Club | 3,000 |
| 4 | Regional Club | 6,500 |
| 5 | Elite Club | 12,000 |

XP must be awarded by trusted server-side events. Client-side purchases and UI interactions cannot award XP. Event source references are idempotent so a competition event cannot be credited twice.

## Facilities and identical mode functionality

| Facility | Required rank | Shared function |
|---|---:|---|
| Training Ground | 2 | Fantasy squad preparation, lineup planning and player performance analysis |
| Medical Centre | 2 | Injury monitoring, medical reports and player availability tracking |
| Recovery Centre | 3 | Weekly workload, recovery and squad availability management |
| Junior Academy | 3 | Junior franchise prospect pathways and youth development tools |
| Centre of Excellence | 4 | Advanced player analysis, scouting and development intelligence |
| Franchise Head Office | 4 | Central franchise administration and operational management |
| Franchise HQ Tower | 5 | Advanced executive reporting and high-level franchise management |

A facility is purchased once and its benefits are shared identically by Classic and Draft. Facilities cannot change the real-world performance of an NRL player.

## Clubhouse staff

The initial staffing catalogue uses role-based virtual staff with rank-gated recruitment and recurring AUD weekly salaries. One active staff member can occupy each role at a time; a dismissed role may be rehired later.

| Role | Required rank | Weekly salary |
|---|---:|---:|
| Head Coach | 1 | $1,200 |
| Groundskeeper | 1 | $800 |
| Assistant Coach | 2 | $1,000 |
| Medical Manager | 2 | $1,200 |
| Recruitment Manager | 3 | $1,500 |
| Finance Manager | 3 | $1,200 |
| Commercial Manager | 3 | $1,200 |
| Operations Manager | 4 | $1,800 |
| Chief Executive | 5 | $3,000 |

Staff salaries are included in weekly operating expenses and deducted once per franchise ISO week. Staff hiring and dismissal are franchise-wide and do not create separate Classic or Draft staff rosters.

## Commercial assets

| Asset | Required rank | Revenue model |
|---|---:|---|
| Merchandise Store | 2 | Merchandise sales |
| Pub / Leagues Club | 3 | Hospitality |
| Motel / Hotel | 3 | Accommodation |
| Small Apartments / Apartment Blocks | 4 | Rental income |

Assets are franchise investments. They do not provide player-performance or scoring benefits. The catalog stores weekly gross income and operating expenses; only operational assets contribute to the weekly financial settlement.

## Stadium and transport

Field improvement and seating upgrades are available at Rank 1. Grandstand development requires Rank 3 and completed seating. Stadium conversion requires Rank 4 and completed grandstand development. Carpark upgrades are available from Rank 1. Team Bus unlocks at Rank 2; Fan Bus unlocks at Rank 3 and requires a Team Bus.

## Economy and persistence

All currency is AUD represented as integer minor units (cents). Financial writes are server-side RPC operations. Purchases are rank-, prerequisite- and balance-checked inside a transaction. Weekly finance settlement is idempotent per franchise and ISO week. Construction records remain under construction until their operational timestamp. Ledger entries are append-only.

The migration source seeds a provisional $100,000.00 starting balance and initial balancing values for purchase prices, weekly revenue, operating expenses and construction durations. These values are game-balance defaults and should be reviewed before production activation.

## Security

- Franchise ownership is tied to auth.users and checked against the authenticated session.
- RLS is enabled on all new tables.
- Authenticated clients have read access only to their own progress, inventory and ledger.
- Client roles cannot directly write balances, purchases, inventory, staff or XP.
- Purchase and upgrade RPCs validate rank, funds and prerequisites.
- XP awarding is restricted to service_role and deduplicated by event reference.
- No service-role key or private credential belongs in frontend code.

## Delivery boundaries

The SQL file `database/supabase/sql/franchise/franchise_hq_gameplay.sql` is a reviewed source migration only. It has not been applied to either hosted Supabase project. The UI therefore fails closed with an unavailable-state message until a separately approved migration is applied. Cloudflare Pages remains connected to GitHub, but production deployments are disabled and no deployment was triggered by this source change.

## Remaining gameplay integrations

The first release establishes Franchise HQ navigation, the persistent economy, progression, infrastructure catalog, role-based staff hiring/payroll and server-authoritative purchase/upgrade rules. It does not claim to implement the full Classic or Draft competition engines, advanced staff contracts/skills/performance progression, real NRL data feeds, automated match-event XP awards, stadium capacity simulation/3D construction or scheduled finance jobs. Basic role-based staff hiring/dismissal and weekly salary expense are included.
