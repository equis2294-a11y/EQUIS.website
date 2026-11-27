# EQUIS upgraded website — deployment guide

This package replaces the earlier demo form. It keeps the EQUIS black/silver look and adds:
- Secure server-side enquiry/order submission to Supabase
- Unique order reference and customer status tracking
- Private admin login using Supabase Auth plus an email allow-list
- Admin order/customer view and status updates
- Basic analytics, inventory list and promotional-offer records
- Bottle designer choices saved with each enquiry
- Optional email notification to your business inbox through Resend

## Important: what is and is not live immediately
The files are prepared, but customer data will NOT be stored or emailed until you configure Supabase and Vercel environment variables. Email alerts also require Resend and a verified sender domain. Do not advertise the new form as operational until you have completed the test below.
Payments are intentionally not included/enabled. Add payments only after an eligible adult business owner configures a merchant account and the legal/business requirements are met.

## 1. Upload to GitHub
1. Extract `EQUIS-upgraded-deployment.zip`.
2. Open your existing GitHub repository for the live site.
3. Replace the old `index.html` and `admin.html` with these new files.
4. Upload the `api` folder, `schema.sql`, `package.json`, `vercel.json`, `.env.example`, and this README.
5. Commit the changes. Do not upload `.env` or real keys.

Expected repository:
```
index.html
admin.html
schema.sql
package.json
vercel.json
.env.example
README.md
api/
  orders.js
  track.js
  admin.js
```

## 2. Create/configure Supabase
An adult owner/guardian should own and administer the business accounts.
1. Open https://supabase.com and create a project.
2. In Project Settings → API, copy the Project URL, anon/public key, and service_role key.
3. Open SQL Editor → New query. Paste all of `schema.sql` and run it.
4. In Authentication → Users, create the admin user using the adult business owner's email and a strong unique password. Confirm the account if Supabase requests it.
5. Keep the service_role key private. Never put it in HTML, GitHub, messages, or a browser-visible variable.

## 3. Add Vercel environment variables
In Vercel, open your existing project → Settings → Environment Variables. Add:
- `SUPABASE_URL` = Supabase Project URL
- `SUPABASE_ANON_KEY` = Supabase anon/public key
- `SUPABASE_SERVICE_ROLE_KEY` = Supabase service_role key (server-only secret)
- `ADMIN_EMAIL` = exactly the admin user's email

Choose Production (and Preview if you want preview testing). Save, then Redeploy the latest deployment.

## 4. Configure the admin page's public Supabase settings
The admin login page needs the non-secret Project URL and anon/public key in the browser. Edit `admin.html` and replace:
```
const SUPABASE_URL=window.EQUIS_SUPABASE_URL||'';
const SUPABASE_ANON_KEY=window.EQUIS_SUPABASE_ANON_KEY||'';
```
with:
```
const SUPABASE_URL='https://YOUR_PROJECT.supabase.co';
const SUPABASE_ANON_KEY='YOUR_SUPABASE_ANON_PUBLIC_KEY';
```
These two values are designed to be public. Do NOT put the service_role key here. Commit and redeploy.

## 5. Configure business email alerts (optional, requires verified sender)
1. Create the business inbox with a reputable email provider (the actual address is your choice).
2. Create a Resend account and verify a domain you control. A free Vercel subdomain is not normally a domain you can verify as your sender domain.
3. In Vercel environment variables add:
   - `RESEND_API_KEY`
   - `OWNER_EMAIL` = business inbox that should receive notifications
   - `RESEND_FROM` = a sender address on the domain you verified in Resend
4. Redeploy.
Without these settings, order submissions still save to Supabase and appear in Admin, but email alerts will not be sent.

## 6. Open and use the admin panel
Visit `https://YOUR-SITE.vercel.app/admin.html`.
Sign in with the Supabase admin user created above. The backend checks both the valid Supabase login and exact `ADMIN_EMAIL` allow-list. Do not share the admin password. Admin panel can view requests, update statuses, and manage internal offers/inventory.

## 7. Test before sharing the website
1. Open the public website in a private/incognito browser.
2. Submit a test enquiry using an email address you can access.
3. Confirm the form returns an `EQ-XXXXXXXX` reference.
4. Sign in at `/admin.html`; confirm the test enquiry appears.
5. Change status to `reviewing` or `confirmed`.
6. Test customer tracking on the public site using that reference and same email.
7. If configured, confirm the business inbox received the notification.
8. Delete the test record from Supabase Table Editor before taking real orders, if desired.

## Security notes
- Service-role key is used only inside Vercel server functions. Never expose it to frontend JavaScript.
- RLS is enabled and direct browser access to all tables is revoked; the API uses the service role after validating admin identity.
- Public tracking returns only order reference and status, and requires both reference and matching email.
- This starter does not include file/logo upload, payment processing, customer accounts, automated customer email, delivery integrations, or production-grade rate limiting. Add these only after testing and appropriate security review.
- Consider enabling Supabase email confirmation, strong passwords, and MFA for the admin user.
- Customer data is personal information: collect only what is needed, restrict admin access, and follow applicable Indian privacy and consumer requirements.
- Inventory and offers are internal records only. They do not alter quotes or guarantee availability.
- Packaged drinking water supply, branding and labels must be handled through appropriately licensed manufacturers and comply with FSSAI/Legal Metrology requirements. The bottle designer is a concept preview, not an approved product label.

## Troubleshooting
- "order system is not configured": check Supabase URL/service-role variables in Vercel and redeploy.
- Admin login says configuration incomplete: replace the two public Supabase constants in `admin.html`, commit and redeploy.
- Admin says not authorised: `ADMIN_EMAIL` must exactly match the Supabase Auth user's email.
- Orders save but email does not arrive: check Resend domain verification, `RESEND_FROM`, `OWNER_EMAIL`, API key, and Vercel logs.
- 404 on `/api/orders`: confirm the `api` folder is at repository root and `package.json` is uploaded, then redeploy.
