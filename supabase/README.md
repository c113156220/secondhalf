# Supabase privacy foundation

`migrations/20261021000100_athlete_enterprise_privacy.sql` creates the initial
organization, athlete profile, consent, sandbox, recruiting-pipeline, and
sponsored-learning tables with Row Level Security enabled.

## Apply to a Supabase project

1. Create or select the intended Supabase project.
2. Link the repository using the Supabase CLI and apply migrations with
   `supabase db push`, or run the migration in the SQL editor after reviewing it.
3. Create organizations and organization memberships through a trusted
   administrative workflow. There are deliberately no client-side policies for
   adding organization members.
4. Create each athlete's public and private profile through an authenticated
   server-side workflow. The public profile contains only the anonymous ID,
   sport background, EXP, and radar values.
5. Add an authenticated Supabase client and server-side data access layer before
   replacing the app's demonstration `localStorage` store.

The client must never contain a Supabase `service_role` key. Use only a
publishable/anon key in the browser, and enforce access through authenticated
sessions and these database policies. A valid athlete consent row is required
for organization members to select private names and contact details.

## Current integration status

The app currently has no Supabase dependency, project URL, publishable key,
authentication flow, or server-side repository. Its portals still use shared
browser `localStorage` for demonstration only. The migration is a database
foundation and has **not** been applied to a live project; the front-end demo
does not gain production security until the app is connected and all reads and
writes are moved behind authenticated Supabase operations.

The scenario generator in the current UI is a deterministic demonstration, not
a call to an AI provider. Athlete learning progress is based on saved course
completion records; recognized hours are derived from the course completion
percentage and do not represent actual viewing time. The ESG view is also based
on demonstration records and is not an audited disclosure.

Sandbox score suggestions average the built-in question bank's explicit
90/70/50 answer rubric for demonstration purposes; they are not an external AI
model or an automated hiring decision. HR must review the original answers and
set the final score.
