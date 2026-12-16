# SalonBook — Salon Appointment Booking Platform

SalonBook is a role-based salon appointment booking platform where customers explore curated salon services, submit appointment requests for available time slots, and pay securely once confirmed. Salon administrators manage the service catalog with image uploads, confirm or cancel booking requests, manage customer access, and review immutable Stripe payment transactions.

## Key Features

- **Public Storefront**: Editorial home page with hero showcase, live featured active services, category directory with active counts, and a 3-step booking guide.
- **Browse Services**: Public catalog showing only active services with live search by service name, category filtering, and price sorting (low-to-high / high-to-low).
- **Protected Service Details & Booking**: Full treatment specifications, live booked-slot detection per date, duplicate slot conflict prevention, and customer-only booking requests.
- **Role-Based Authentication & JWT**: Email/password sign-up and sign-in with strict password rules (6+ characters, uppercase, lowercase), server-side `scrypt` password hashing, JWT verification via `Authorization: Bearer` and `HttpOnly; Secure; SameSite=None; Partitioned` cookies, and server-side role/blocked-user checks on every protected API.
- **First-Run Admin Setup**: Public registration strictly creates customer accounts. Configure `ADMIN_EMAIL` and `ADMIN_PASSWORD` in environment variables, or claim the single initial admin account securely on first run via the sign-in screen.
- **Customer Dashboard**: Overview metrics, appointment management (details, cancel pending requests, pay confirmed appointments), and profile editing with image upload or URL.
- **Admin Dashboard**: Studio KPI overview, full service CRUD with validated binary image upload (PNG/JPEG/WebP), activate/deactivate toggle, appointment confirmation/cancellation, customer block/unblock controls, immutable transaction ledger, and profile editing.
- **Verified Stripe Checkout & Webhook Flow**: Uses the official Stripe SDK when `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` are configured, and provides a built-in test-mode checkout that routes every payment outcome through the exact same HMAC-SHA256 verified webhook handler (`/api/payments/webhook`).

## Technology Stack

- **Frontend**: React 19, TypeScript, Vite, React Router, Tailwind CSS v4, Lucide Icons
- **Backend**: Node.js, Express.js, TypeScript, Zod validation, Multer image uploads
- **Authentication**: JSON Web Tokens (`jsonwebtoken`), `crypto.scrypt` password hashing, `cookie-parser`
- **Payments**: Stripe Checkout + HMAC-SHA256 verified webhook handler (`/api/payments/webhook`)
- **Data Collections**: Four normalized collections (`users`, `services`, `appointments`, `transactions`) persisted to `data/salonbook.json` out of the box (with `MONGODB_URI` placeholder for external cluster wiring).

## Installation & Running Locally

```bash
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:3001` in your browser.

## Deploying to Vercel

The Vercel configuration builds the Vite frontend as a static site and deploys
`api/[...path].ts` as the Express API function, so `/api/*` requests reach the
backend. In the Vercel project settings, set `JWT_SECRET` to a long, random
secret before deploying (for example, generate one with
`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`).

Vercel function filesystems are temporary. SalonBook currently uses a local
JSON file for its database and local uploads, so user accounts, appointments,
transactions, and uploaded files are not durable across function instances or
deployments. Use a persistent database and image-storage service before
launching this as a production booking service.

For a production build:

```bash
npm run build
NODE_ENV=production npm start
```

## Required Environment Variables

Names only (never commit actual secret values):

- `PORT` — Server port (default `3001`)
- `NODE_ENV` — `development` or `production`
- `APP_URL` — Public base URL of the deployed application
- `JWT_SECRET` — Secret key for signing and verifying JWT tokens
- `BETTER_AUTH_SECRET` — Optional alias for auth signing secret
- `ADMIN_EMAIL` — Optional initial administrator email
- `ADMIN_PASSWORD` — Optional initial administrator password
- `MONGODB_URI` — Optional MongoDB connection string
- `STRIPE_SECRET_KEY` — Stripe secret API key (leave blank for built-in signed test checkout)
- `STRIPE_WEBHOOK_SECRET` — Stripe webhook endpoint signing secret
- `STRIPE_PUBLISHABLE_KEY` — Stripe publishable key
- `IMGBB_API_KEY` — Optional ImgBB API key for hosted image uploads (falls back to local validated `/uploads`)
- `GOOGLE_CLIENT_ID` — Optional Google OAuth client ID
- `GOOGLE_CLIENT_SECRET` — Optional Google OAuth client secret
