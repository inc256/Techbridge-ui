# Bridge Skills UI Monorepo

Detailed workspace documentation: [MONOREPO.md](./MONOREPO.md)

This repository is now organized as a frontend monorepo with three separate TanStack Start apps:

- `apps/student` for the learner experience
- `apps/tutor` for the instructor experience
- `apps/admin` for the operations and governance experience

Each app is independently runnable and buildable, while the root workspace manages shared dependencies.

## Development

Install dependencies once at the repository root:

```sh
npm install
```

Start one app at a time:

```sh
npm run dev:student
npm run dev:tutor
npm run dev:admin
```

The student, tutor, and admin apps proxy `/api` requests to `http://127.0.0.1:8002` during local development. Add the Supabase project URL and anon/publishable key to the app's `.env.local`:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-or-publishable-key
VITE_PASSWORD_RESET_REDIRECT_URL=https://student.techbridge.namielusgroup.com/auth/reset-password
```

Set `VITE_PASSWORD_RESET_REDIRECT_URL` separately for each deployed portal
(student, tutor, or admin). In Supabase Auth, set the Site URL to the main
production origin and add each portal's reset and verification callback to
Additional Redirect URLs. If a reset email opens `localhost`, it usually means
the deployed redirect was not allowlisted or the Supabase Site URL/template
fallback is still configured for localhost.

Do not use a Supabase service-role key in the browser. On localhost the API base defaults to `/api` and uses the Vite proxy. On deployed hosts it defaults to `https://backend.techbridge.namielusgroup.com/api`; set `VITE_API_BASE_URL` in the Vercel project environment to override it.

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in each deployed frontend's build environment as well. The apps intentionally fail clearly if these values are missing rather than connecting to a fallback Supabase project.

Build all apps:

```sh
npm run build
```

Build a single app:

```sh
npm run build:student
npm run build:tutor
npm run build:admin
```

## Structure

- `apps/student` keeps only student-facing routes and auth
- `apps/tutor` keeps only tutor-facing routes and auth
- `apps/admin` keeps only admin-facing routes and auth

## Built with

- TanStack Start
- TypeScript
- React
- Tailwind CSS
