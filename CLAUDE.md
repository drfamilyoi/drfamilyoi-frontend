# DrFamilyOi Admin Frontend

React 19 + Vite admin website for DrFamilyOi. The production API is the Spring
Boot backend on Render, while features that are safe under Row Level Security
access Supabase directly with the publishable key.

## Local setup

Copy `.env.example` to `.env` and provide these public client values:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_API_BASE_URL` (normally `https://drfamilyoi-backend.onrender.com`)

Never put a Supabase secret/service-role key or an account password in this
repository. Run locally with `npm install` then `npm run dev`. Before pushing,
run `npm run build`. Project-wide lint currently includes pre-existing issues;
do not claim the whole repository is lint-clean unless `npm run lint` passes.

## Authentication and authorization

The real Admin login is Supabase Auth. `src/pages/Login.jsx` and `src/App.jsx`
accept only a JWT/session whose role is `ADMIN` (or `admin`). UI checks are not
the security boundary: database writes must still be protected by RLS and
`public.is_admin()`.

The demo accounts under `src/services/authService.js` belong to the older
prototype portal and are not credentials for the real Admin workspace.

## DFOI-216 · Manage Daily Health Tips

The Admin route is `/health-tips`:

- UI: `src/pages/DailyHealthTips.jsx` and `DailyHealthTips.css`
- Supabase operations: `src/services/healthTipsService.js`
- Table: `public.daily_tips`
- Image bucket: public `daily-tip-images`
- Source migration: mobile repository
  `migrations/057_daily_health_tips.sql` (applied manually 06/10/2026)

Admin can create, edit, activate/deactivate and permanently delete tips. Title
and content are required; image is optional. Images may be JPG, PNG, WEBP or GIF
and must be no larger than 5 MB. Upload paths start with the authenticated Admin
UUID (`<admin_uid>/<random_filename>`), matching the Storage policy. The table
stores only the public image URL. Replacing/removing/deleting a managed image
also attempts to remove its Storage object.

Deactivation preserves the row but excludes it from future mobile rotation.
Deletion permanently removes the row. The mobile DFOI-58 client reads only
active tips and may keep today's selected tip in its local cache until the date
changes, so an Admin edit/deactivation is not guaranteed to replace a tip that
was already selected on a device that day.

Do not bypass the service with service-role credentials. If CRUD fails with an
RLS error or the image bucket is missing, verify migration 057 and the user's
Admin role instead of weakening policies.

## Render deployment

`render.yaml` defines a static site built with `npm ci && npm run build`, output
directory `dist`, and an SPA rewrite from `/*` to `/index.html`. Render deploys
the `dev` branch, so feature-branch changes are not live until merged into
`dev` (or the Render service is intentionally pointed at another branch).

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Render. They are public
client configuration, but should still be managed as environment values. The
backend URL is already declared as `VITE_API_BASE_URL` in `render.yaml`.
