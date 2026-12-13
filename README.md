# NAINTRAM

Next.js App Router, TypeScript, Tailwind CSS, Supabase, Zustand, and Razorpay storefront.

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy the environment template:

   ```bash
   cp .env.example .env.local
   ```

   On Windows PowerShell:

   ```powershell
   Copy-Item .env.example .env.local
   ```

3. Fill `.env.local` with the values from your Supabase and Razorpay projects:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_test_your_key_id
   RAZORPAY_KEY_SECRET=your-razorpay-test-secret
   RAZORPAY_WEBHOOK_SECRET=your-razorpay-webhook-secret
   ```

   Never expose `SUPABASE_SERVICE_ROLE_KEY`, `RAZORPAY_KEY_SECRET`, or
   `RAZORPAY_WEBHOOK_SECRET` through a `NEXT_PUBLIC_` variable or client component.

4. Apply `supabase/schema.sql` in the Supabase SQL Editor. This creates tables,
   RLS policies, the signup profile trigger, checkout tables, and the atomic
   `create_paid_order` database function.

   Alternatively, with PostgreSQL tooling and the database connection string:

   ```bash
   psql "$DATABASE_URL" -f supabase/schema.sql
   ```

5. Run the seed:

   ```bash
   npm run seed
   ```

   The seed uses `SUPABASE_SERVICE_ROLE_KEY` and creates:

   - 12 real catalog products
   - 5 sample Auth customers
   - 15 past orders over the last 30 days

   Seed order IDs begin with `seed_`. Re-running the seed removes only those
   seeded orders, resets seeded product stock, and recreates the demo data.

6. Start the app:

   ```bash
   npm run dev
   ```

   Open `http://localhost:3000`.

## Sample customer accounts

The seed creates these accounts with password `Naintram123!`:

- `customer1@naintram.example.com`
- `customer2@naintram.example.com`
- `customer3@naintram.example.com`
- `customer4@naintram.example.com`
- `customer5@naintram.example.com`

## Make a user an admin

Find the user's UUID from the Supabase Auth dashboard or `profiles` table, then
run this in the Supabase SQL Editor:

```sql
UPDATE profiles
SET role = 'admin'
WHERE id = '00000000-0000-0000-0000-000000000000';
```

The user must sign out and sign in again so the refreshed session and middleware
receive the updated role.

## Razorpay test payment

Use Razorpay Test Mode and test API keys. Official Indian test card details:

- Card number: `4100 2800 0000 1007`
- CVV: any random CVV
- Expiry: any future date
- OTP: enter a random OTP between 4 and 10 digits for success

Use a random OTP below 4 digits to simulate failure. Test cards only work in
Razorpay Test Mode and do not deduct real money.

For the webhook backup, add this URL in Razorpay:

```text
https://your-vercel-domain.vercel.app/api/checkout/webhook
```

Subscribe to `payment.captured` and set `RAZORPAY_WEBHOOK_SECRET` to the webhook
secret shown by Razorpay.

## Vercel deployment

1. Push the repository to GitHub/GitLab/Bitbucket.
2. Import it in Vercel and select the repository.
3. Keep the framework preset as **Next.js**.
4. Add the environment variables listed above in Vercel Project Settings.
5. Add the production Supabase URL and keys, not the local development values.
6. Deploy.
7. In Razorpay Dashboard, configure the webhook URL for the deployed domain:

   ```text
   https://your-domain.com/api/checkout/webhook
   ```

8. Redeploy if environment variables were changed after the first deployment.

## Validation

```bash
npx tsc --noEmit
npm run lint
npm run build
```
