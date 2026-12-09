# Roblox Alts (Cloudflare Pages + Supabase + Stripe)

Frontend: React + Vite on Cloudflare Pages. Backend: Cloudflare Pages Functions in `functions/api/`. Database/auth: Supabase.

## Setup
1. Supabase: create a project, run `supabase/schema.sql` in the SQL editor. Auth → Email: turn off "Confirm email" for instant signup.
2. Local: `cp .env.example .env`, fill it in, run `npm i && npm run seed-owner` to create the owner (`sandwichrover`) with your password.
3. Push this folder to a GitHub repo.
4. Cloudflare dashboard → Workers & Pages → Create → Pages → Connect to Git. Build command `npm run build`, output directory `dist`.
5. Pages project → Settings → Variables and Secrets. Add:
   - Plain (also used at build): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
   - Secrets (encrypted): `SUPABASE_URL` (same URL), `SUPABASE_SERVICE_ROLE_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`
6. Redeploy so the variables apply.

## Stripe
- Keys: Stripe (Test mode) → Developers → API keys. Only the secret key (`sk_test_`) is used, since Checkout is a redirect; the publishable key isn't needed.
- Webhook: Developers → Webhooks → Add endpoint → `https://YOUR-SITE.pages.dev/api/stripe-webhook`, event `checkout.session.completed`. Reveal the signing secret (`whsec_`) and save it as `STRIPE_WEBHOOK_SECRET`, then redeploy.
- Test: card `4242 4242 4242 4242`, any future date, any CVC. The order appears under My Orders and stock drops by 1. Stripe's webhook log should show 200.
- Live: finish Stripe business verification, switch off Test mode, create a live key and a new live webhook (new `whsec_`), update the two secrets, redeploy, then buy and refund one small item.
