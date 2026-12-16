# DFM franchise module

## Franchise onboarding (preview)
Verified email and completed personal profile are required before onboarding. SMS MFA is optional and requires a configured Supabase Phone MFA provider; set VITE_SMS_MFA_ENABLED=true only after that configuration is tested. Existing verified factors are never silently bypassed. No authenticator-app enrollment is offered.
Franchise identity and colours are saved as owner-restricted drafts. Apply the two new SQL sources in the isolated preview project before testing; apply separately to production only after review. The AI designer supports Modern Sporting, Traditional Crest and Minimalist. The same-origin logo API must enforce authenticated ownership, quota limits, uniqueness and approval before launch. Never put service credentials in VITE_* variables. Until the API is enabled, the designer fails closed and drafts remain resumable. Game management is outside this release.


## Revised starter onboarding
After verified email and profile completion, enter franchise identity directly. SMS MFA is settings-only; provider-enrolled factors still require AAL2. Apply ../../../database/supabase/sql/franchise/franchise_security_optional.sql after the original franchise migration; existing identities, palettes and logos are preserved. Apply ../../../database/supabase/sql/franchise/home_ground_selection.sql after the optional-security and logo migrations. Home Ground Selection follows logo approval, uses the persisted profile postcode, and creates exactly three equally equipped Level 1 — Grassroot Start-up Club layouts. The owner selects one, supplies a ground name and reviews the full franchise. Server-side launch enforcement requires a current saved choice; identity or logo changes invalidate that selection. Existing launched franchises are not retroactively changed.
The initial visual implementation is a deterministic illustrated SVG ground preview, not AI photorealistic artwork. The private postcode map is a curated preview subset (not a complete official ABS classification). DFM labels are private and optional secondary environments allow only two categories. Only scene attributes are returned. Populate and validate comprehensive Australian geographical coverage before production; unknown postcodes fail closed and never default to a fabricated region. Source methodology: ABS ASGS Postal Areas and geographic correspondences, https://www.abs.gov.au/statistics/standards/australian-statistical-geography-standard-asgs/ ; NSW region/postcode reference https://www.nsw.gov.au/education-and-training/resources/smart-and-skilled-regions ; Australia Post postcode finder https://auspost.com.au/postcode . No new paid services or progression levels beyond the starter ground are enabled.

Strict $0 policy: no paid AI Gateway or subscriptions. Free-model trial and official branding approval are separate.

## Internal DFM design engine
No external inference or AI bindings. Browser Canvas renders original procedural dolphin artwork and text-only marks. Unsupported mascot subjects fail before reservation. Three server-reserved slots and explicit restart remain enforced. This is a limited procedural prototype, not a trained AI model. Private persistent artwork and trusted final approval are not yet implemented. Existing shared daily reservation cap remains pending review. Preview only; no production deployment.


## Supabase source layout
Reviewed SQL source files are maintained centrally in `database/supabase/sql/franchise/`. These files are source artifacts only; moving them does not apply migrations or alter a live Supabase project. Apply scripts only through the separately approved database change process and in their documented dependency order.


## Franchise management foundation
The additive management domain foundation is located in `management/`. It defines rank progression, stadium validation and upgrade gates, staff roles/contracts/payroll, facility condition and benefits, asset valuation, and AUD finance calculations. See `management/README.md` and `../../../../docs/architecture/dfm-franchise-management.md`. The source SQL `../../../database/supabase/sql/franchise/franchise_management_foundation.sql` is unapplied and requires a separate database approval. These domain functions are not yet connected to authenticated persistence or dashboard routes; no client-supplied financial or progression values are authoritative.
