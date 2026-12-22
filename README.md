# Proof: online CV builder

Fill in your details or upload an old PDF CV, switch between six designs without retyping, and download a PDF or an editable Word file. Guests can do all of that; an account is only needed to keep CVs.

Built with Next.js (App Router), React, TypeScript, Tailwind CSS and Supabase.

## Run it on your computer

You need Node 20 or newer and Google Chrome (used to make PDFs).

```bash
npm install
cp .env.example .env.local    # then fill it in, see below
npm run dev                   # http://localhost:3000
```

In `.env.local`, set `CHROME_PATH`:

- Windows: `C:\Program Files\Google\Chrome\Application\chrome.exe`
- macOS: `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`
- Linux: `/usr/bin/google-chrome`

Without Supabase keys the site still works for guests. Accounts and admin stay switched off.

## Set up Supabase (accounts and admin)

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor**, paste all of `supabase/schema.sql`, and run it.
3. From **Project Settings > API**, copy the project URL and the `anon` public key into `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Never use the `service_role` key here.
4. In **Authentication > URL Configuration**, set the Site URL to your live address and add `http://localhost:3000/**` and `https://your-site.vercel.app/**` as redirect URLs.
5. Sign up on your site, then make yourself admin in the SQL Editor:

```sql
insert into public.profiles (id, is_admin)
select id, true from auth.users where email = 'you@example.com'
on conflict (id) do update set is_admin = true;
```

The admin page is at `/admin`. It is not linked from the menu.

Supabase's built-in email sender allows only a few messages an hour. Before real users arrive, add your own SMTP under **Authentication > Emails**.

## Deploy on Vercel

1. Import this repository at [vercel.com/new](https://vercel.com/new).
2. Add the two `NEXT_PUBLIC_SUPABASE_*` variables. Leave `CHROME_PATH` unset.
3. Deploy. Then download one PDF from the live site to confirm the PDF function works.

`NEXT_PUBLIC_*` values are baked in at build time, so redeploy after changing them.

## Add a new design

1. Copy `src/templates/minimalist` to `src/templates/<your-key>`.
2. Change the `key`, names, CSS (scoped under `.cv-<your-key>`) and layout.
3. Import it in `src/templates/registry.ts` and add it to `renderers`.

The editor, preview, PDF and Word export pick it up. Nothing else changes. Deploy, then in `/admin` choose **Add template** and select your layout, so it appears in the public catalogue. (Without Supabase it appears straight from the registry.)

In `/admin` you can also make new catalogue entries from an existing layout with another accent colour, name, category and thumbnail, with no code.

Word files are built from each template's `docx` settings (font, one or two columns, heading style). They match the design closely but not pixel for pixel. If a design uses a new font, install it with `npm i @fontsource/<font>`, list it in `fonts`, and import it in `src/app/layout.tsx`.

## Tests

```bash
npm run typecheck
CHROME_PATH=/path/to/chrome npm test
```

The tests export every design to PDF and read it back through the importer. Without `CHROME_PATH` the PDF tests are skipped.

## Where things live

| Path | What it does |
| --- | --- |
| `src/lib/cv.ts` | The CV data model |
| `src/templates/` | One folder per design, plus the registry |
| `src/lib/pdf.ts`, `src/lib/docx.ts` | Exporters |
| `src/lib/parse.ts` | Reads an uploaded PDF CV |
| `src/components/` | Editor, dashboard, admin, pages |
| `supabase/schema.sql` | Tables and row-level security |

## Known limits

- PDF import is a best guess. It works best on text-based CVs with standard section headings. Scanned images are not read, and users should check the result.
- Page break lines in the preview are approximate; the downloaded PDF is exact.
- The export and import routes have no rate limit. On a busy public site, add one (for example Vercel Firewall).
- There is no password reset screen yet.
