# Fad Cri

Fad Cri is a nail studio booking application. Next.js serves the public site, customer appointments, and the admin calendar. Supabase provides authentication, PostgreSQL, and storage. PayMongo handles the booking fee and Resend delivers booking notifications.

## Local setup

1. Install Node.js 22 or newer, Docker, and the Supabase CLI. Run `npm ci`.
2. Run `supabase start` and `supabase db reset --local` to apply the migrations and seed local services, hours, and booking settings.
3. Copy `.env.example` to `.env.local`. Use `supabase status` to find the local API URL and keys. For development, use PayMongo test credentials and their matching webhook signing secret. Set `NEXT_PUBLIC_SITE_URL` to the URL customers and PayMongo should return to.
4. Run `npm run dev` and open [localhost:3000](http://localhost:3000). Sign up and complete onboarding to create a customer profile.

To test the admin screens, promote a dedicated local test account from the local SQL editor after it has completed onboarding.

```sql
UPDATE public.user_table SET user_role = 'ADMIN'
WHERE user_email = 'your-local-admin@example.com';
```

Enable Google and Facebook separately in the Supabase Auth provider settings if you want to test those flows. Add your application's `/auth/callback` and `/reset-password` URLs to the Supabase redirect allowlist.

## Verification

```sh
npm run lint
npm run typecheck
npm run build
bash supabase/tests/booking-concurrency.sh
```

Run the database checks against the seeded local stack.

```sh
psql postgresql://postgres:postgres@127.0.0.1:54322/postgres -v ON_ERROR_STOP=1 -f supabase/tests/booking.sql
```

CI runs both database checks on an isolated local stack. For an end-to-end payment check, use PayMongo test mode and forward its signed events to `/api/paymongo/webhook`. Subscribe to `payment.paid`, `payment.failed`, and `checkout_session.payment.paid`. Check that a paid event confirms the booking, redelivery does not send a second email, and leaving checkout offers a way to resume.

New bookings use PayMongo Checkout v2 with pass-on fees enabled. `BOOKING_FEE` is the target net after PayMongo processing fees. The hosted checkout shows the customer the final total, and `checkout_session.payment.paid` must report the quoted net before the booking is confirmed. Apply `20261204000400` before deploying this checkout flow.

## Manual payments during a PayMongo outage

Apply all pending migrations through `20261204000600`, set the server environment variable `BOOKING_PAYMENT_MODE=manual`, and restart or redeploy the app. Customers reserve a slot for 30 minutes, scan the supplied PNB transfer QR, and upload their receipt as a JPG, PNG, or WebP image up to 5 MB. A receipt submitted during the hold reserves the slot for up to 24 hours from submission or until the appointment starts, whichever comes first. Customers who already transferred can upload the receipt after their hold expires.

In **Admin → Schedule → List**, open a transfer under **Bank transfers awaiting verification**. Open the private receipt, match the reference and exact amount against the bank record, and enter the verified bank reference. Supabase stores receipts in the private `PAYMENT_RECEIPTS` bucket. Verification confirms the booking if the slot is available. If the slot is unavailable, the payment is recorded and the appointment shows that it needs follow-up for a refund or another time. Rejecting a transfer releases the hold. Transfers submitted under the previous text-reference flow can still be reviewed.

When PayMongo is available again, set `BOOKING_PAYMENT_MODE=paymongo` or remove the variable, then restart or redeploy. Existing manual transfers can still be submitted and reviewed. A pending PayMongo session must expire at PayMongo before its appointment can switch to manual transfer. Keep the existing PayMongo webhook configured so in-flight transactions can still reconcile.

## Existing deployments

For a fresh project, apply the migration files in order. For a project built with the older standalone SQL, first compare its database with the baseline and take a backup. Once the baseline is confirmed, record migration `20261204000100` as already applied with Supabase migration repair. Apply the newer migrations and deploy the matching app together. The old routes and the new database permissions are incompatible. Configure the PayMongo signing secret and Resend key before enabling payment traffic.

Appointments hold a time for five minutes. Customers can resume or cancel an unpaid checkout. A replacement checkout is created only after PayMongo confirms that the old session has expired. If money arrives after the hold or the slot has become unavailable, the payment is recorded for manual review and the appointment is left unconfirmed. Review the transaction in PayMongo, then contact the customer about a refund or another time. Admin notifications are stored in `booking_notification`. PayMongo redeliveries can retry delivery for up to 23 hours after the first attempt. Review any older rows with a null `sent_at` before sending them manually.

Appointment photos are private. Authorized appointment detail screens generate short-lived image links. Existing public object URLs pointing to this Supabase project are resolved to their stored objects. Profile avatars remain publicly readable, with uploads restricted to the signed-in user's folder.
