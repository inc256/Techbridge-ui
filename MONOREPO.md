# Monorepo Guide

This document explains how the current Bridge Skills UI monorepo is organized, how the apps are started, and what is shared versus isolated.

## Overview

This repository uses npm workspaces from the root `package.json` to manage three frontend apps in one codebase:

- `apps/student`
- `apps/tutor`
- `apps/admin`

Each app is a separate TanStack Start application with its own routes, auth page, port, and build output. The root of the repository is no longer a runnable app.

## How The Monorepo Works

The root `package.json` declares:

```json
"workspaces": ["apps/*"]
```

That tells npm to treat each folder under `apps/` as a workspace package.

The root also owns the shared dependency installation. That means:

- dependencies are installed once from the repo root with `npm install`
- workspace packages can use those dependencies without maintaining separate `node_modules` folders
- root scripts can call into individual apps with `--workspace`

## App Layout

Each app has its own local config and source tree:

### Student App

- `apps/student/package.json`
- `apps/student/tsconfig.json`
- `apps/student/components.json`
- `apps/student/vite.config.ts`
- `apps/student/src/**`

### Tutor App

- `apps/tutor/package.json`
- `apps/tutor/tsconfig.json`
- `apps/tutor/components.json`
- `apps/tutor/vite.config.ts`
- `apps/tutor/src/**`

### Admin App

- `apps/admin/package.json`
- `apps/admin/tsconfig.json`
- `apps/admin/components.json`
- `apps/admin/vite.config.ts`
- `apps/admin/src/**`

## What Is Separate

These parts are isolated per app:

- route files
- auth pages
- app entry route
- local Vite config
- local TypeScript config
- local port numbers

Current app entry points:

- `apps/student/src/routes/index.tsx`
- `apps/tutor/src/routes/index.tsx`
- `apps/admin/src/routes/index.tsx`

Current dev ports:

- student: `3001`
- tutor: `3002`
- admin: `3003`

Current preview ports:

- student: `4001`
- tutor: `4002`
- admin: `4003`

## What Is Shared

Right now the monorepo shares dependencies through the root workspace installation, but it does **not** yet have a dedicated shared package such as `packages/ui`.

So at the moment:

- packages are shared from the root install
- code is still duplicated between apps where the apps were split from the original single project

That means you can work immediately, but long-term cleanup would usually extract common code into reusable workspace packages.

## Root Scripts

The main scripts live in the root `package.json`:

- `npm run dev:student`
- `npm run dev:tutor`
- `npm run dev:admin`
- `npm run build`
- `npm run build:student`
- `npm run build:tutor`
- `npm run build:admin`

What they do:

- `dev:*` starts one workspace app
- `build` builds all workspace apps
- `build:*` builds a single workspace app

## Deploying to Vercel

Deploy each app as a separate Vercel project connected to this repository. Set the **Root Directory** to the app directory (`apps/student`, `apps/tutor`, or `apps/admin`); each app's `vercel.json` installs dependencies from the workspace root and configures its SPA rewrite. Use Node.js 22 for Vite 8.

Set these variables for both Production and Preview in every app project:

- `VITE_API_BASE_URL=https://backend.techbridge.namielusgroup.com/api`
- `VITE_SUPABASE_URL`: the Supabase project URL.
- `VITE_SUPABASE_ANON_KEY`: the Supabase publishable/anon key.
- `VITE_PASSWORD_RESET_REDIRECT_URL`: the portal-specific production reset callback:
  - Student: `https://student.techbridge.namielusgroup.com/auth/reset-password`
  - Tutor: `https://tutor.techbridge.namielusgroup.com/auth/reset-password`
  - Admin: `https://admin.techbridge.namielusgroup.com/auth/reset-password`

The API base URL has a production fallback, but setting it explicitly ensures all three deployments target the same backend. `VITE_*` values are included in browser assets. Do not put service-role keys or other private credentials in these variables.

In Supabase Auth URL Configuration, set the production Site URL and add
the three reset callbacks (and their `/verify-email` callbacks) under
Additional Redirect URLs. If Supabase does not allow the requested redirect,
it may fall back to the configured Site URL.

## Deploying to Cloudflare Pages

Deploy each app as a separate Pages project connected to this repository. Leave the root directory at the repository root, use the React (Vite) framework preset, and set `NODE_VERSION` to `22`.

| Pages project | Build command | Build output directory |
| --- | --- | --- |
| Student | `npm run build:student` | `apps/student/dist` |
| Tutor | `npm run build:tutor` | `apps/tutor/dist` |
| Admin | `npm run build:admin` | `apps/admin/dist` |

Cloudflare Pages detects the root `package-lock.json` and installs the workspace dependencies. Set `VITE_API_BASE_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and the portal-specific `VITE_PASSWORD_RESET_REDIRECT_URL` variables for both Production and Preview builds.

These are client-side SPAs; Pages serves `index.html` for unmatched paths as long as there is no top-level `404.html` in the build output. No Pages Functions are required for the current frontend builds.

## Typical Workflow

### Install dependencies

Run this once from the repo root:

```sh
npm install
```

### Start one app

Choose the workspace you want:

```sh
npm run dev:student
```

or

```sh
npm run dev:tutor
```

or

```sh
npm run dev:admin
```

### Build one app

```sh
npm run build:admin
```

### Build all apps

```sh
npm run build
```

## Where To Make Changes

If you want to change student behavior, edit files under:

- `apps/student/src/**`

If you want to change tutor behavior, edit files under:

- `apps/tutor/src/**`

If you want to change admin behavior, edit files under:

- `apps/admin/src/**`

If you want to change workspace-level behavior, edit files such as:

- `package.json`
- `README.md`
- `MONOREPO.md`
- `tsconfig.json`
- `eslint.config.js`

## Important Notes

- The old root app was removed. The repo root is no longer where application routes live.
- The open editor may still point at removed root paths if a tab was left open before the migration.
- Use the app folders under `apps/` as the source of truth.
- Each app builds independently even though dependencies are installed from one place.

## Current Tradeoff

This monorepo is already functional, but it is still in an intermediate architecture state:

- good: separate deployable apps
- good: isolated role-specific routes and auth
- good: one install and one workspace root
- not yet ideal: repeated components and utility code across apps

The next architectural improvement would usually be introducing shared workspace packages, for example:

- `packages/ui`
- `packages/lib`
- `packages/config`

That would reduce duplication and make changes easier to apply across all three apps.