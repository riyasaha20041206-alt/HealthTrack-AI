# HealthTrack-AI — corrected project

## Frontend (Netlify)
- Publish directory: project root (the folder containing `Login.html`).
- Entry page: `Login.html`.
- Supabase browser config is in `supabase-config.js`; it contains only the Supabase **publishable** key. Never put a Supabase secret key or OpenAI key in frontend files.
- Supabase Auth email confirmation redirect should allow `https://flourishing-platypus-5fad7d.netlify.app/**` and the Site URL should be your deployed login URL.

## Supabase table
Table `health_records` must contain: `id`, `user_id` (uuid), `record_date` (date), `weight` (float8), `blood_pressure` (text), `blood_sugar` (float8), `heart_rate` (int4), `water_intake` (float8), `sleep_hours` (float8). Enable RLS. Policies for authenticated users: SELECT/DELETE `USING (auth.uid() = user_id)`; INSERT `WITH CHECK (auth.uid() = user_id)`; UPDATE both USING and WITH CHECK same expression.

## Backend (Render)
- Root directory: `backend`
- Build command: `npm install`
- Start command: `npm start`
- Set `OPENAI_API_KEY` in Render Environment Variables (never commit `.env`). Keep existing Render URL.

## Flow
Login/Register → Dashboard → save one record per day to Supabase → after 7 records call Render `/analyze` → report reads only the signed-in user's last 7 records → PDF download.

## Important
The app currently limits the report to the latest 7 saved records, and daily duplicate prevention is by local calendar date. This is a tracking aid, not a medical diagnostic tool. Test with a separate test account before sharing.
