# Incense

A shared incense timer. Light a stick, share the page, and others watch it burn with you.

## Run locally

```bash
npm install
cp .env.example .env
```

Fill `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env`, then:

```bash
npm run dev
```

For sync, create a [Supabase](https://supabase.com) project and run `supabase/schema.sql` in the SQL Editor.

Ads are optional. After AdSense approval, set `VITE_ADSENSE_CLIENT` and `VITE_ADSENSE_SLOT`.

Do not commit `.env`.
