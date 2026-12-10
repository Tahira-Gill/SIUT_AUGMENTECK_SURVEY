# SIUT × Augmentec review

Two public survey forms and one private dashboard.

| Link | Who uses it | Login? |
|---|---|---|
| `/augmentec` | Augmentec team: **Q1 Integrations and data migration** | No |
| `/siut` | SIUT committees and departments: **Q2 Working with Augmentec** | No |
| `/admin` | You only: results dashboard + CSV export | Yes |
| `/` | Landing page with both forms | No |

Stack: Next.js 14 · Supabase · Vercel

---

## Step 1: Supabase: create the tables
1. Go to https://supabase.com and open your project (an existing free one is fine).
2. Left menu → **SQL Editor** → **New query**.
3. Open `supabase/schema.sql` from this folder, copy everything, and paste it in.
4. Find `YOUR_EMAIL_HERE@siut.org` and change it to **your email**.
5. Click **Run**. The results at the bottom should list 4 items.

## Step 2: Supabase: create your dashboard login
1. Left menu → **Authentication** → **Users** → **Add user** → **Create new user**.
2. Enter the **same email** as in Step 1, choose a password, and tick **Auto confirm user**.
3. Click **Create user**.

## Step 3: Supabase: copy your keys
1. Left menu → **Project Settings** (gear icon) → **API** (or **API Keys**).
2. Copy two values into a notepad:
   - **Project URL**, for example `https://abcd1234.supabase.co`
   - **anon public** key (or **Publishable** key)
   Do **not** use the `service_role` / secret key.

## Step 4: GitHub: upload the code
1. Go to https://github.com → **+** (top right) → **New repository**.
2. Name: `siut-augmentec-survey`. Choose **Private**. Don't tick any boxes. Click **Create repository**.
3. On the next page click **uploading an existing file**.
4. Unzip `siut-augmentec-survey.zip` on your computer. Open the folder, select **everything inside it**
   (`app`, `lib`, `supabase`, `package.json`, `package-lock.json`, `README.md`, `.gitignore`, `.env.example`)
   and drag it into the GitHub page.
   Hidden files starting with `.` may not show; that's fine, they're optional.
5. Click **Commit changes**.

## Step 5: Vercel: put it online
1. Go to https://vercel.com → **Add New…** → **Project**.
2. Find `siut-augmentec-survey` → **Import**.
3. Open **Environment Variables** and add two:
   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | your Project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | your anon / publishable key |
4. Click **Deploy**. Wait 1–2 minutes for the confetti.
5. Copy your link, for example `https://siut-augmentec-survey.vercel.app`.

## Step 6: Test before sharing
1. Open `…vercel.app/siut`, fill in a test response, and submit.
2. Open `…vercel.app/augmentec`, fill in a test response, and submit.
3. Open `…vercel.app/admin`, sign in, and check that both appear under their tabs.
4. Delete the test rows in Supabase → **Table Editor** → `siut_feedback` / `augmentec_response`
   → tick the row → **Delete**.

## Step 7: Share
- To Augmentec: `https://<your-project>.vercel.app/augmentec`
- To SIUT committees and departments: `https://<your-project>.vercel.app/siut`
- Keep `/admin` for yourself.

---

## Troubleshooting
| Problem | Fix |
|---|---|
| “Supabase is not configured” | The env variables are missing or misspelt in Vercel. Fix them, then **Deployments → ⋯ → Redeploy**. |
| Submit fails with “violates row-level security” | Re-run `schema.sql` in the SQL Editor. |
| Dashboard is empty after login | The email you log in with must exactly match the one in `schema.sql`. Fix it by running: `delete from survey_admins; insert into survey_admins values ('you@siut.org');` |
| “Invalid login credentials” | Re-check the password, or reset it under Authentication → Users. |

## Changing questions or lists
Edit `lib/survey.js` on GitHub (pencil icon) → **Commit**. Vercel redeploys automatically.
