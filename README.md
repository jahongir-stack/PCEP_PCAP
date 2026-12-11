# PYTHON CERTIFICATION MOCK EXAM — PCEP & PCAP Exam Simulator

A full-stack, production-ready Python certification mock exam platform built with **Next.js 14 (App Router)**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, **Prisma ORM**, and **PostgreSQL**.

## Features

- **Two Dedicated Certification Tracks**:
  - **PCEP** — Certified Entry-Level Python Programmer (Default: 30 questions, 40 minutes, 70% passing)
  - **PCAP** — Certified Associate Python Programmer (Default: 40 questions, 65 minutes, 70% passing)
- **Cryptographic Randomization & Server-Side Security**:
  - Backend-only Fisher-Yates shuffling (`crypto.randomInt`) for question selection and option ordering.
  - Strict separation of PCEP and PCAP question pools.
  - `correctAnswers` and `explanation` are **never** sent to the browser during an active exam session.
  - Server-side timer validation (`expiresAt`) and server-side transactional grading.
- **Fullscreen & Proctoring Monitoring**:
  - Uses Browser Fullscreen API, Page Visibility API (`visibilitychange`), Window Focus/Blur (`blur`), and `beforeunload`.
  - Logs all monitoring events (`FULLSCREEN_EXIT`, `FULLSCREEN_REENTER`, `TAB_SWITCH`, `WINDOW_BLUR`) to PostgreSQL with timestamps.
  - Configurable violation limits and automatic exam termination/submission.
  - *Browser Limitation Note*: Standard web browsers cannot block OS-level shortcuts such as `Alt+Tab` or `Cmd+Tab`. Instead, the platform detects focus loss, tab switching, and fullscreen exits in real time, warns the candidate, and enforces configured violation policies. No webcam or microphone is activated.
- **6 Supported Question Types**:
  - `single_choice`, `multiple_choice`, `true_false`, `code_output`, `fill_in_blank`, `matching`
- **Admin Dashboard & Bulk Import/Export**:
  - Full question CRUD, preview, duplicate, search, and filters.
  - Bulk import via **JSON**, **CSV**, or **Excel (`.xlsx`)** with per-row validation and duplicate detection.
  - Downloadable JSON import template and bulk export (JSON, CSV, XLSX).
  - Configurable exam rules, monitoring limits, user roles, and global site settings.

---

## Local Development Setup

### 1. Prerequisites
- Node.js 18.18+ (or 20+)
- PostgreSQL 14+ (local or managed e.g. Neon, Supabase, Railway)

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your PostgreSQL connection string and a secure `AUTH_SECRET`:
```bash
cp .env.example .env
```

Example `.env`:
```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/python_cert_exam?schema=public"
AUTH_SECRET="replace-with-a-secure-32-plus-char-random-secret-key"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
ADMIN_EMAIL="admin@pythoncert.local"
ADMIN_USERNAME="admin"
ADMIN_PASSWORD="ChangeMe123!@#"
```

### 4. Run Database Migrations & Seed
```bash
npx prisma generate
npx prisma migrate dev --name init
npm run db:seed
```
This creates the initial Admin account (using `ADMIN_EMAIL` / `ADMIN_PASSWORD`), default `PCEP` and `PCAP` exam configurations, and global `SiteSetting`.

### 5. Start Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000). Sign in at `/login` with your seeded admin credentials to upload questions at `/admin/import-export` or `/admin/questions/editor`.

---

## Production Deployment (Vercel + Managed PostgreSQL)

1. Provision a managed PostgreSQL database (e.g., **Neon**, **Supabase**, or **Vercel Postgres**).
2. Set the environment variables in your Vercel Project Settings:
   - `DATABASE_URL`
   - `AUTH_SECRET` (generate with `openssl rand -base64 32`)
   - `NEXT_PUBLIC_APP_URL` (your production domain)
   - `ADMIN_EMAIL`, `ADMIN_USERNAME`, `ADMIN_PASSWORD` (for initial seed)
3. Deploy to Vercel (`vercel --prod` or connect your Git repository). Vercel will run `npm run build` (`prisma generate && next build`).
4. Run migrations and seed against your production database:
   ```bash
   npx prisma migrate deploy
   npm run db:seed
   ```
5. Change the admin password after first login in `/profile`.
