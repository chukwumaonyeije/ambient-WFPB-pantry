# Ambient WFPB Pantry

A voice-first recipe assistant that turns available ingredients into practical, oil-free, whole-food plant-based meals. Users sign in with an email magic link, generate up to 10 recipes per day, and keep a private recipe history.

> Recipes and nutrition context are AI-generated for educational use. They may contain errors and are not medical advice.

## What changed

- Public landing page with passwordless email sign-in
- Supabase authentication and per-user recipe storage protected by Row Level Security
- Server-side Gemini requests so the shared API key is never shipped to the browser
- Atomic 10-generation daily quota per user
- Voice and typed ingredient input, meal selection, recipe history, deletion, copying, and PDF export
- Responsive, accessible interface with appropriately cautious health language

## Architecture

- **React + Vite + Tailwind CSS** for the interface
- **Supabase Auth** for email magic links
- **Supabase Postgres** for private recipes and quota counters
- **Vercel Functions** for authenticated Gemini requests
- **Gemini 2.5 Flash** with structured JSON output

## Local setup

### 1. Install dependencies

```bash
npm install
```

### 2. Create Supabase resources

1. Create a Supabase project.
2. Open the SQL editor and run [`supabase/migrations/202608170001_initial_schema.sql`](supabase/migrations/202608170001_initial_schema.sql).
3. In **Authentication → URL Configuration**, set the Site URL and add redirect URLs for local development and production, such as:
   - `http://localhost:3000/**` when using `vercel dev`
   - `https://your-project.vercel.app/**`
4. Confirm email authentication is enabled. Supabase sends a magic link by default when `signInWithOtp` is called with an email.

### 3. Configure environment variables

Copy `.env.example` to `.env.local` and replace the placeholders:

```bash
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
GEMINI_API_KEY=your_gemini_api_key
```

`VITE_SUPABASE_URL` and the publishable key are intended for the browser. `SUPABASE_SERVICE_ROLE_KEY` and `GEMINI_API_KEY` are server secrets and must never use the `VITE_` prefix.

### 4. Run the full application

The recipe endpoint is a Vercel Function, so use the Vercel development server:

```bash
vercel dev
```

For frontend-only work, `npm run dev` starts Vite on `http://localhost:5173`, but recipe generation will not work without a server for `/api/generate-recipe`.

## Validation

```bash
npm run lint
npm run build
npm audit --omit=dev
```

## Deploy to Vercel

1. Import this GitHub repository into Vercel.
2. Add all five environment variables from `.env.example` to the Vercel project.
3. Deploy, then add the production URL to Supabase Auth redirect URLs.
4. Test a new-user magic link, recipe generation, history loading, deletion, and the daily limit.

## Security notes

- The Vercel Function verifies the Supabase access token before calling Gemini.
- The service-role key only exists on the server.
- Row Level Security prevents users from reading or deleting another user's recipes.
- Quota updates are atomic and reset at midnight UTC.
- Recipe inputs are limited to 1,000 characters.

## Browser support

Typing works in modern browsers. Voice input depends on the Web Speech API and works best in Chrome or Edge; the interface falls back to typed input when speech recognition is unavailable.

Built by Dr. Chukwuma I. Onyeije, MD, FACOG.
