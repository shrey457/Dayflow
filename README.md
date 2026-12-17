# Dayflow HRMS

Dayflow is a full-stack Human Resource Management System built with Next.js, TypeScript, Tailwind CSS, Prisma, and PostgreSQL. It provides role-based workspaces for Admins and Employees covering employee onboarding, daily attendance tracking, time-off approvals, compensation configuration, and company branding.

## Screenshots

### People Directory (Admin)
![People Directory](docs/screenshots/people-directory.png)

### Employee Onboarding (Admin)
![Add Team Member](docs/screenshots/add-team-member.png)

### Time-Off Approval Queue (Admin)
![Admin Time Off](docs/screenshots/admin-time-off.png)

### Attendance Tracker (Employee)
![Employee Attendance](docs/screenshots/employee-attendance.png)

### Time Off & Leave Calendar (Employee)
![Employee Time Off](docs/screenshots/employee-time-off.png)

## Tech Stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS v4 with light and dark mode (`next-themes`)
- **Database & ORM:** PostgreSQL (Neon or any standard Postgres) with Prisma 7 (`@prisma/adapter-pg`, `pg`)
- **Authentication:** HTTP-only JWT session cookies (`jsonwebtoken`) and `bcryptjs` password hashing
- **Forms & Icons:** `react-hook-form`, `lucide-react`

## Role-Based Features

### Admin Capabilities
- **Admin Overview (`/admin`):** Live headcount, daily check-in count, pending leave approvals with inline Approve/Reject actions, recent activity feed, and CSV directory export.
- **People Directory (`/dashboard`, `/admin/employees`):** Search and filter all team members by live shift status (`Active`, `Completed`, `Offline`) and open any employee record.
- **Employee Onboarding (`/register`):** Create new Employee or Admin accounts with automatically generated Employee IDs and copyable temporary passwords.
- **Organization Attendance (`/dashboard/attendance`, `/admin/attendance`):** Browse daily check-in/check-out records, work hours, and overtime across the team.
- **Leave Queue & Balances (`/dashboard/leaves`, `/admin/leaves`):** Review submitted requests (Approve or Reject with mandatory comments) and track annual Paid/Sick leave allocations.
- **Compensation & Profile Control (`/dashboard/profile/[id]`):** Configure monthly/yearly wage, working days per week, earnings breakdown percentages (Basic, HRA, Standard Allowance, Bonus, LTA, Fixed Allowance), PF contributions, and Professional Tax.
- **Workspace Settings (`/dashboard/settings`):** Customize company name, brand color, and company logo.

### Employee Capabilities
- **Clock In / Clock Out:** Clock in and out from the top navigation shift pill or directly on the Attendance page (`/dashboard/attendance`).
- **Personal Attendance (`/dashboard/attendance`):** View monthly logs, daily work/overtime hours, approved leave days, and payable days.
- **Time Off (`/dashboard/leaves`):** Check Paid (24 days) and Sick (7 days) balances, submit leave requests with dates and reasons, view request history/admin comments, and inspect the monthly status calendar.
- **Self-Service Profile (`/dashboard/profile`):** Update Resume/Overview, Personal & Bank details, and account password (Compensation settings remain hidden and Admin-only).

## Getting Started (Local Setup)

### 1. Prerequisites
- **Node.js 20.9+** and **npm**
- A **PostgreSQL** database (e.g. a free [Neon](https://neon.tech) project, Supabase, or local PostgreSQL)

### 2. Clone and Install Dependencies
```bash
git clone <your-repo-url>
cd Dayflow-main
npm install
```

### 3. Configure Environment Variables
Create a `.env.local` file in the project root (you can copy [.env.example](.env.example)):

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DB_NAME?sslmode=require"
JWT_SECRET="replace-with-a-long-random-secret"
```

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string (`POSTGRES_PRISMA_URL` and `POSTGRES_URL` are also supported). |
| `JWT_SECRET` | Yes in production | Secret used to sign session cookies (minimum 16 characters; generate with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`). |

### 4. Push the Database Schema 
Create the database tables (`User`, `Attendance`, `LeaveRequest`, `CompanySettings`):

```bash
npm run db:push
```

### 5. Run the App
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 6. Create Your First Admin Account
1. When the database has no users, the `/login` page displays a **Create initial Admin account** link.
2. Fill in your company name, name, email, and password to create the initial Admin user.
3. Once signed in as Admin, use **People -> Add Employee** (`/register`) to create Employee accounts and copy their generated Login ID and password to test the Employee workspace.

## Available Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Generate Prisma Client and build for production |
| `npm run start` | Run the production build locally |
| `npm run lint` | Run ESLint |
| `npm run db:push` | Push `prisma/schema.prisma` to PostgreSQL |
| `npm run db:migrate` | Apply Prisma migrations (`prisma migrate deploy`) |

## Project Structure

```text
├── docs/
│   └── screenshots/         # UI screenshots embedded in README
├── prisma/
│   ├── schema.prisma        # PostgreSQL data models
│   └── migrations/          # Initial PostgreSQL migration SQL
├── src/
│   ├── app/
│   │   ├── admin/           # Admin overview, directory, attendance, leave queue
│   │   ├── api/             # REST endpoints (auth, users, attendance, leaves, settings)
│   │   ├── dashboard/       # People directory, attendance, time off, profiles, settings
│   │   ├── login/           # Sign-in page
│   │   └── register/        # Initial setup & Admin user onboarding
│   ├── components/          # TopNav and ThemeProvider
│   ├── lib/                 # Prisma client (pg adapter) and JWT/session/date helpers
│   └── types/               # Shared TypeScript interfaces
├── .env.example             # Environment variable template
└── prisma.config.ts         # Prisma 7 CLI configuration
```

## Optional Production Deployment (Vercel)

If you choose to deploy to Vercel later:
1. Import the repository into Vercel and connect a PostgreSQL database (Neon or Vercel Postgres) so `DATABASE_URL` is configured.
2. Set `JWT_SECRET` (at least 16 characters) in **Vercel -> Project Settings -> Environment Variables**.
3. Run `npx prisma db push` (or `npx prisma migrate deploy`) once against your production database.
4. Deploy—Vercel runs `postinstall` (`prisma generate`) and `npm run build` automatically.
