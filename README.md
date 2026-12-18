# Arise Farms & Estate

Vite/React storefront and Express/Prisma API for an agricultural and estate-management platform.

The frontend and API remain separate services:

- Frontend: React 19, React Router, Vite
- API: Node.js, Express 5
- Database: PostgreSQL
- ORM: Prisma 6
- Authentication: HTTP-only cookie sessions and double-submit CSRF tokens
- Payments: Pi Browser SDK and Pi Platform API

## Requirements

- Windows 10 or 11
- Node.js 20.17+ or 22.9+
- npm
- PostgreSQL 16 or another compatible PostgreSQL release
- A configured Pi developer application and backend API key for real Pi payments

The currently active local test environment uses Node.js 26, but Node.js 20 or 22 is recommended for normal project support.

## Repository layout

- `src/`: React storefront, authentication UI, admin dashboard, cart and legal pages
- `server/src/`: Express API, authentication, validation and Pi payment routes
- `server/prisma/schema.prisma`: PostgreSQL/Prisma data model
- `server/prisma/migrations/`: non-destructive migration history
- `start-arise.ps1`: start the frontend and API
- `stop-arise.ps1`: stop processes recorded by the startup script
- `check-arise.ps1`: report LAN URLs and port status
- `vercel.json`: frontend SPA rewrites and Vercel build settings

## Local installation

### 1. Install prerequisites

Confirm supported Node.js and npm versions:

```powershell
node --version
npm --version
```

PostgreSQL 16 must be installed and running. Windows can confirm the service:

```powershell
Get-Service postgresql-x64-16
Test-NetConnection 127.0.0.1 -Port 5432
```

Install project dependencies and generate the Prisma client:

```powershell
npm install
npm run db:generate
```

PostgreSQL must be running and a database must exist before migrations.

### 2. Configure server environment

Create `server/.env` from the repository environment template:

```powershell
Copy-Item .env.example server/.env
```

Then replace all placeholders in `server/.env`. Keep real credentials out of Git.

Required values include:

```text
DATABASE_URL
SESSION_SECRET
ADMIN_EMAIL
ADMIN_PASSWORD
HOST
PORT
FRONTEND_PORT
FRONTEND_ORIGIN
PUBLIC_API_URL
PI_API_KEY
PI_API_BASE_URL
PI_SANDBOX
PI_PAYMENT_ENABLED
VITE_PI_SANDBOX
```

Generate a strong session secret locally rather than inventing or sharing it.

Example local database URL shape:

```text
postgresql://postgres:<local-password>@127.0.0.1:5432/arise_farms?schema=public
```

Use the actual PostgreSQL username and password configured on the host.

Example backend-only Pi settings:

```text
PI_API_KEY=<server-only-key>
PI_API_BASE_URL=https://api.minepi.com/v2
PI_SANDBOX=true
PI_PAYMENT_ENABLED=true
```

Pi API keys and PostgreSQL credentials must remain in `server/.env` or backend deployment variables. Never add `PI_API_KEY` to a `VITE_` variable.

## Database setup

Create the `arise_farms` database once if it does not exist:

```powershell
psql -U postgres -h 127.0.0.1 -d postgres
```

Inside `psql`:

```sql
CREATE DATABASE arise_farms;
\q
```

Do not use destructive reset or drop commands. Apply the existing migrations and seed the initial categories/admin account:

```powershell
npm run db:migrate
npm run db:seed
```

To create a database with PostgreSQL's command line on Windows:

```powershell
& "C:\Program Files\PostgreSQL\16\bin\psql.exe" -U postgres -h 127.0.0.1 -d postgres -c "CREATE DATABASE arise_farms;"
```

Run this only if the database does not already exist.

The migration command deploys existing migrations and does not drop database data. The seed creates or updates:

- Six product categories
- The configured administrator account

Verify migration status:

```powershell
npx prisma migrate status --schema server/prisma/schema.prisma
```

## Run locally

### Option A: Two terminal workflow

Start PostgreSQL first, then run the API and frontend in separate terminals:

```powershell
npm run api:dev
npm run dev:lan
```

Default local addresses:

- Frontend: `http://localhost:5173`
- API: `http://localhost:3000`
- API liveness: `http://localhost:3000/api/health/live`
- Database readiness: `http://localhost:3000/api/health`

The API and frontend scripts can also be started together with:

```powershell
.\start-arise.ps1
```

Stop processes recorded by that script with:

```powershell
.\stop-arise.ps1
```

Check ports and LAN URLs with:

```powershell
.\check-arise.ps1
```

The startup script checks for `server/.env`, Node.js, private IPv4 addresses, and port conflicts. It does not create database credentials or change firewall settings.

### Option B: PowerShell automation

Check the host and port status:

```powershell
.\check-arise.ps1
```

Start the backend and frontend:

```powershell
.\start-arise.ps1
```

The script starts the API on `3000` and Vite on `5173`, writes process IDs to `.arise-pids.json`, and prints the LAN URLs. It does not add firewall rules or stop unrelated processes.

Stop the processes started by the script:

```powershell
.\stop-arise.ps1
```

If a service was started directly in another terminal instead of through the script, stop it with `Ctrl+C` in that terminal.

### 4. Verify the running system

Open:

- Frontend: `http://localhost:5173`
- Admin: `http://localhost:5173/admin`
- Network Access, for an authenticated administrator: `http://localhost:5173/network-access`

Verify API and database health:

```powershell
Invoke-RestMethod http://127.0.0.1:3000/api/health/live
Invoke-RestMethod http://127.0.0.1:3000/api/health
Invoke-RestMethod http://127.0.0.1:3000/api/payments/pi/config
Invoke-RestMethod http://127.0.0.1:3000/api/products
```

The Pi config response must report `enabled: true` and `sandbox: true` before Testnet payment testing.

### 5. First customer/admin test

1. Open `/admin`.
2. Sign in with the `ADMIN_EMAIL` and `ADMIN_PASSWORD` configured in `server/.env`.
3. Confirm the dashboard loads.
4. Add at least one product with a category, Pi-denominated price and stock quantity.
5. Open the storefront and add the product to the cart.
6. Enter delivery details and select **Pay with Pi π**.
7. Complete approval and completion only inside a configured Pi Testnet environment.

## LAN hosting

The Vite development server binds to `0.0.0.0:5173`. The Express API binds to `0.0.0.0:3000`.

The frontend and API use same-origin API requests in LAN development because Vite proxies `/api` to `127.0.0.1:3000`.

Set `FRONTEND_ORIGIN` to a comma-separated list of exact allowed origins:

```text
FRONTEND_ORIGIN=http://localhost:5173,http://LAPTOP-LAN-IP:5173
PUBLIC_API_URL=http://LAPTOP-LAN-IP:3000
```

Replace `LAPTOP-LAN-IP` with the laptop's current private IPv4 address. The `/network-access` page is administrator-only and refreshes detected host/network information.

For a Vercel frontend, set:

```text
VITE_API_BASE_URL=https://your-api-origin
```

Set the deployed API `FRONTEND_ORIGIN` to the exact HTTPS frontend origin. Do not use a wildcard origin.

### Windows Firewall

Windows Firewall and Microsoft Defender remain enabled.

Narrow Private-profile rules may allow:

- TCP `5173` for Vite
- TCP `3000` for Express

PostgreSQL port `5432` must remain local to the laptop and must not be opened to the LAN.

Do not add router port forwarding or expose the application to the public internet for local development.

## Authentication and security

- Passwords are hashed with bcrypt.
- Sessions use HTTP-only cookies.
- Mutating requests require CSRF double-submit validation.
- Registration and login have rate limiting.
- Administrative routes require both authentication and the `ADMIN` role.
- CORS accepts only configured exact frontend origins.
- Helmet adds security response headers.
- LAN access does not grant administrator privileges.

The authenticated `/network-access` page reports only:

- Host and private IPv4 information
- Frontend and backend ports
- Database and hosting status
- Recent application connection metadata
- Active application session count

## API overview

- `GET /api/health/live`: process liveness
- `GET /api/health`: PostgreSQL readiness
- `GET /api/products`: active product catalog
- `GET /api/products/categories`: product categories
- `POST /api/auth/csrf`: CSRF cookie and token
- `POST /api/auth/register`: customer registration
- `POST /api/auth/login`: account login
- `POST /api/auth/logout`: account logout
- `GET /api/auth/me`: authenticated user
- `POST /api/contact`: persist a contact message
- `POST /api/newsletter/subscribe`: start newsletter confirmation
- `GET /api/newsletter/confirm`: confirm newsletter subscription
- `GET /api/newsletter/unsubscribe`: unsubscribe flow
- `POST /api/orders`: create a pending order and reserve stock
- `GET /api/admin/dashboard`: administrator dashboard metrics
- `GET /api/admin/products`: administrator product data
- `POST /api/products`: administrator product creation
- `PATCH /api/products/:id`: administrator product update
- `DELETE /api/products/:id`: administrator product deactivation
- `GET /api/orders`: administrator order list
- `PATCH /api/orders/:reference/status`: administrator order status update
- `GET /api/payments`: administrator payment review
- `/api/payments/pi/*`: Pi initialize, approve, complete and reconcile operations

Mutating requests include the CSRF token from `/api/auth/csrf` in `X-CSRF-Token` and use `credentials: "include"`.

## Pi Network payments

The backend verifies Pi access tokens and payment/provider records before marking an order paid. The frontend must not hold the Pi API key.

Set only in `server/.env`:

```text
PI_API_KEY=<server-only-key>
PI_SANDBOX=true
PI_API_BASE_URL=https://api.minepi.com/v2
```

Pi SDK behavior can be restricted by registered app domains and callback configuration. A private LAN IP may not be accepted for callbacks. Pi sandbox testing requires the exact configured app, network mode, API key and callback environment.

The application does not simulate successful payments. An order is paid only after provider verification and transaction matching.

The checkout exposes `Pay with Pi π` and records testnet/mainnet mode, Pi payment method, provider payment ID, payer UID/username, and blockchain transaction ID.

Payment routes:

- `POST /api/payments/create-order`
- `POST /api/payments/approve`
- `POST /api/payments/complete`
- `POST /api/payments/incomplete`
- `GET /api/payments/status/:paymentId`

The existing `/api/payments/pi/*` routes remain supported for payment initialization, approval, completion, cancellation, reconciliation and provider operations.

## Pi native Sign-in

The app uses the native Pi Browser authentication flow, not the OAuth redirect flow:

```text
VITE_PI_SANDBOX=true
```

The sign-in button calls `Pi.init({ version: "2.0", sandbox: true })` and then:

```text
Pi.authenticate(['username'], onIncompletePaymentFound)
```

The short-lived access token is sent to `POST /api/auth/pi/authenticate`. The Express backend verifies it through `GET /v2/me`, creates or retrieves the local customer by the verified Pi `uid`, and establishes the existing HTTP-only session.

Do not store the access token in local storage or database records. Pi Sign-in and Pi payments remain separate flows:

- Sign-in uses `Pi.authenticate(['username'])`.
- Payments continue using `Pi.authenticate(['username', 'payments'])` and `/api/payments/pi/*`.

### Pi Developer Portal setup

1. Register the Development URL in the Pi Developer Portal.
2. Register the same public LAN or locally exposed URL as the Sandbox URL when Pi Sandbox testing requires it.
3. Confirm the app is enabled for the correct Testnet/Sandbox network.
4. Configure the backend Pi API key in `server/.env`.
5. Set `VITE_PI_SANDBOX=true` and `PI_SANDBOX=true` for local Testnet development.
6. Set the sandbox value to `false` only for verified production/Mainnet testing.

Native `Pi.authenticate()` does not require an OAuth Client ID or redirect URI. Do not create or assume a Pi client secret.

## Frontend routes

- `/`: storefront
- `/admin/*`: administrator dashboard
- `/privacy-policy`: privacy policy
- `/terms-and-conditions`: terms and conditions
- `/network-access`: administrator-only local network status

Vercel SPA routing is configured in `vercel.json`.

## Vercel frontend deployment

Configure these frontend variables in Vercel:

```text
VITE_API_BASE_URL=https://your-exact-api-origin
VITE_PI_SANDBOX=false
```

Configure the backend deployment with:

```text
DATABASE_URL=<PostgreSQL-connection-url>
SESSION_SECRET=<random-secret-at-least-32-characters>
FRONTEND_ORIGIN=https://YOUR_VERIFIED_DOMAIN
PUBLIC_API_URL=https://your-exact-api-origin
PI_API_KEY=<server-only-Pi-key>
PI_API_BASE_URL=https://api.minepi.com/v2
PI_SANDBOX=true
PI_PAYMENT_ENABLED=true
NODE_ENV=production
```

Use HTTPS for production. Set exact CORS origins, with no wildcard origin. Never place `PI_API_KEY` in a `VITE_` variable.

## Checks

Run all core checks:

```powershell
npm install
npm ls --depth=0
npm run db:generate
npm run lint
npm run api:test
npm run build
```

Run the database migration status check separately:

```powershell
npx prisma migrate status --schema server/prisma/schema.prisma
```

## Complete stop and restart sequence

Stop the application:

```powershell
.\stop-arise.ps1
```

Or stop the API and frontend terminals with `Ctrl+C`.

Restart PostgreSQL if needed:

```powershell
Start-Service postgresql-x64-16
```

Then restart the application:

```powershell
.\start-arise.ps1
```

Database-backed tests require PostgreSQL and valid server environment configuration.

## Current local verification

The following have been verified in the local environment:

- PostgreSQL 16 service running
- `arise_farms` database created
- Initial Prisma migration applied
- Prisma client generated
- Administrator account seeded
- Database health connected
- Customer registration and login
- Administrator login and role enforcement
- Unauthenticated admin route rejection
- Frontend and API LAN listeners
- Private-network firewall rules for ports 5173 and 3000

No product catalog rows are seeded automatically. The initial seed creates categories and an administrator only.

## Current implementation limits

- Pi credentials have not been verified through a live sandbox callback.
- No general cancellation/refund policy is published.
- No customer-facing order-history page is implemented.
- No customer-facing delivery tracking page is implemented.
- No equipment marketplace transaction flow is implemented.
- Contact messages are stored but may not be routed to an inbox.
- Resend credentials are required for newsletter email delivery.
- Automated order expiry, stock release and payment reconciliation are not scheduled.
- Database backups and production deployment are operational responsibilities.

## Troubleshooting

### API will not start

- Confirm `server/.env` exists.
- Confirm `DATABASE_URL`, `SESSION_SECRET`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` are valid.
- Confirm PostgreSQL is running on port `5432`.
- Confirm port `3000` is not occupied.

### Frontend will not start

- Confirm port `5173` is not occupied.
- Run `npm install` again if dependency resolution fails.
- Use `npm run dev:lan` for LAN binding.

### LAN device cannot connect

- Confirm the laptop and client are on the same trusted Wi-Fi/LAN.
- Use the private IPv4 displayed by `.\check-arise.ps1`.
- Confirm the Windows network profile is Private.
- Confirm firewall rules allow TCP ports `5173` and `3000`.
- Do not expose PostgreSQL port `5432`.

### Database connection fails

Verify the user, password, host and database name in `DATABASE_URL`. PostgreSQL must accept TCP connections on `127.0.0.1:5432`.

### Pi callbacks fail

Private LAN URLs are not automatically valid Pi callback origins. Configure the exact registered Pi app origin and use a supported HTTPS/public callback environment for Pi integration testing.
