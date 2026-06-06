# LifeOS — Personal Productivity Hub

A full-stack personal productivity app built with Next.js 14, featuring expense tracking, habit tracking, todo management, analytics, and Google Slides export.

## ✨ Features

- **🔐 Auth** — Email/password registration + Google OAuth
- **💸 Expense Tracker** — Log expenses with categories, monthly view, visual breakdown
- **🎯 Habit Tracker** — 7-day grid, streaks, color-coded habits
- **✅ Todo List** — Priority levels, due dates, categories, completion tracking
- **📊 Analytics** — Charts for spending, habit consistency, task completion
- **📊 Google Slides Export** — Auto-generate weekly habit + todo summary slides
- **📱 Mobile-First** — Fully responsive with bottom nav on mobile

## 🚀 Quick Start

### 1. Clone & Install

```bash
git clone <your-repo>
cd lifeos
npm install
```

### 2. Set Up Database (Supabase — Free)

1. Go to [supabase.com](https://supabase.com) → New Project
2. Go to Settings → Database → Connection String (URI)
3. Copy the connection string

### 3. Configure Environment Variables

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```env
DATABASE_URL="postgresql://..."         # Your Supabase connection string
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="run: openssl rand -base64 32"
GOOGLE_CLIENT_ID="..."                  # From Google Cloud Console
GOOGLE_CLIENT_SECRET="..."
```

### 4. Set Up Google APIs (for Slides export)

1. Go to [console.cloud.google.com](https://console.cloud.google.com)
2. Create a new project → Enable **Google Slides API** + **Google Drive API**
3. Go to APIs & Services → Credentials → Create Credentials → OAuth2 Client ID
4. Application type: **Web Application**
5. Add authorized redirect URI: `http://localhost:3000/api/auth/callback/google`
6. Copy Client ID and Client Secret to `.env.local`
7. Go to OAuth consent screen → Add test users (your email)

### 5. Initialize Database

```bash
npm run db:generate    # Generate Prisma client
npm run db:push        # Push schema to database
```

### 6. Run the App

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 14 (App Router) |
| Database | PostgreSQL (Supabase) |
| ORM | Prisma |
| Auth | NextAuth.js |
| Styling | Tailwind CSS |
| Charts | Recharts |
| Animations | CSS + Tailwind |
| Google APIs | googleapis |
| Deployment | Vercel |

---

## 📦 Deploy to Vercel

```bash
npm install -g vercel
vercel
```

Add all environment variables in Vercel dashboard → Settings → Environment Variables.

For `NEXTAUTH_URL`, use your production domain: `https://your-app.vercel.app`

---

## 📁 Project Structure

```
src/
├── app/
│   ├── auth/
│   │   ├── login/page.tsx         # Login page
│   │   └── register/page.tsx      # Register page
│   ├── dashboard/
│   │   ├── page.tsx               # Dashboard home
│   │   ├── expenses/page.tsx      # Expense tracker
│   │   ├── habits/page.tsx        # Habit tracker
│   │   ├── todos/page.tsx         # Todo list
│   │   ├── analytics/page.tsx     # Charts & analytics
│   │   ├── slides/page.tsx        # Google Slides export
│   │   └── layout.tsx             # Dashboard layout (auth guard)
│   ├── api/
│   │   ├── auth/                  # NextAuth routes
│   │   ├── expenses/route.ts      # Expense CRUD
│   │   ├── habits/route.ts        # Habit CRUD
│   │   ├── habits/log/route.ts    # Habit log toggle
│   │   ├── todos/route.ts         # Todo CRUD
│   │   └── slides/route.ts        # Google Slides export
│   ├── globals.css                # Global styles
│   └── layout.tsx                 # Root layout
├── components/
│   └── layout/
│       ├── DashboardLayout.tsx    # Sidebar + mobile nav
│       └── Providers.tsx          # Session + toast providers
├── lib/
│   ├── auth.ts                    # NextAuth options
│   ├── prisma.ts                  # Prisma client
│   ├── google-slides.ts           # Slides generation logic
│   └── utils.ts                   # Helpers & constants
├── middleware.ts                   # Auth middleware
└── types/
    └── next-auth.d.ts             # Type extensions
prisma/
└── schema.prisma                  # Database schema
```

---

## 🔒 Security Notes

- Passwords are hashed with bcrypt (12 rounds)
- API routes validate session on every request
- Database queries are scoped to the authenticated user
- Google tokens stored per-user and refreshed automatically

---

## 💡 Tips

- **Currency**: Currently set to INR (₹). Change in `src/lib/utils.ts` → `formatCurrency()`
- **Add more expense categories**: Edit `EXPENSE_CATEGORIES` in `src/lib/utils.ts`
- **Custom habit icons/colors**: Edit `HABIT_ICONS` and `HABIT_COLORS` in `src/lib/utils.ts`
- **Slides content**: Customize the slides structure in `src/lib/google-slides.ts`
