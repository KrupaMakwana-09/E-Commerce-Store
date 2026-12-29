# Select Dresses — Full-Stack E-Commerce

Select Dresses is a luxury women's and kidswear storefront with a React/Vite frontend and an Express/Mongoose API. The UI uses ivory, alabaster, sand, champagne-gold, and obsidian styling; the backend includes catalog, authentication, cart, wishlist, checkout, orders, coupons, Razorpay, notifications, and admin analytics.

## Requirements

- Node.js 20 or newer and npm.
- MongoDB Atlas, SMTP, Cloudinary, and Razorpay credentials only for the corresponding live integrations. Do not commit credentials.

## Local setup

1. Install frontend dependencies:

   ```powershell
   npm ci --prefix client
   ```

2. Copy `client/.env.example` to `client/.env`. The defaults use the local API at `http://localhost:5000/api`.
3. Copy `server/.env.example` to `server/.env`; set a random `JWT_SECRET` of at least 32 characters and the `MONGODB_URI` when ready to run the API. `MONGO_URI` is also accepted for existing local setups.
4. Install backend dependencies and start the API:

   ```powershell
   npm ci --prefix server
   npm run dev --prefix server
   ```

   The API starts only after MongoDB connects. Its readiness endpoint is `http://localhost:5000/api/health`.
5. In another terminal, start Vite:

   ```powershell
   npm run dev --prefix client
   ```

6. To seed products and the initial admin account, configure `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PHONE`, and a strong `ADMIN_PASSWORD` in `server/.env`, then run `npm run seed --prefix server`.

When `VITE_API_BASE_URL` is unset, the frontend intentionally uses browser-based Demo Mode. Demo data and passwords are for previews only; they are not a production persistence or authentication mechanism.

The frontend lives under `client/`; the API and its independently managed dependencies live under `server/`.

## Environment configuration

### Frontend

Set these at Vite build time:

- `VITE_API_BASE_URL`: full API base URL ending in `/api`; use HTTPS in production.
- `VITE_RAZORPAY_KEY_ID`: public Razorpay Key ID only. Secret keys must remain in the backend environment.

### Backend

Copy `server/.env.example` to `server/.env` and configure only the integrations being used:

- `MONGODB_URI`: MongoDB connection string (Atlas can be configured later).
- `CLIENT_ORIGIN`: exact allowed storefront origin(s), comma-separated. Production origins must use HTTPS.
- `JWT_SECRET` and `JWT_EXPIRES_IN`: JWT signing configuration; use a random secret of at least 32 characters.
- `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASS`, `EMAIL_FROM`, `ADMIN_NOTIFICATION_EMAIL`: SMTP and notification delivery.
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`: payment and webhook verification.
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`: image storage.
- `TRUST_PROXY`: number of trusted reverse-proxy hops (default `0`). Set only to match the deployment topology.
- `PORT`, `NODE_ENV`, and the `ADMIN_*` values for server/seed configuration.

Place real values in the hosting provider's secret/environment-variable manager. Do not place private values in frontend variables, source files, images, or this repository. Razorpay production keys and live email sending must be enabled only at an approved launch.

## Tests and checks

```powershell
npm --prefix client test
npm run build --prefix client
npm audit --prefix client
npm --prefix server test
npm --prefix server audit
```

`npm --prefix client test` delegates to the backend unit/security suite using Node's built-in test runner. Backend syntax can be checked with:

```powershell
Get-ChildItem server -Recurse -Filter *.js | ForEach-Object { node --check $_.FullName }
```

Full checkout, order, notification-delivery, and admin API integration tests require a test MongoDB database. SMTP and Razorpay flows require their respective test credentials and webhook configuration; do not use live payment credentials for routine development.

## Production and deployment preparation

Deploy the static frontend and Node API as separate services or containers:

1. Build the frontend with the production `VITE_API_BASE_URL` and approved public Razorpay Key ID using `npm run build --prefix client`. Serve the generated `client/dist/` directory from an HTTPS-enabled static host with SPA fallback to `client/index.html`.
2. Run the backend with `NODE_ENV=production`, a production `CLIENT_ORIGIN` allowlist using HTTPS, `MONGODB_URI`, and secrets injected by the host. The server rejects missing/invalid production CORS origins.
3. Terminate TLS at the hosting platform or trusted reverse proxy. Helmet applies security headers, including HSTS; configure `TRUST_PROXY` to the actual trusted hop count only.
4. Configure the Razorpay webhook URL as `https://<api-host>/api/payments/webhook` and the matching webhook secret in the backend environment. Keep test keys until live launch approval.
5. Monitor `/api/health`; it returns `503` until the database is connected. Keep SMTP, Atlas, Cloudinary, and Razorpay secrets out of build arguments and frontend artifacts.

Authentication currently uses signed Bearer JWTs stored by the frontend; this application does not use authentication cookies, so cookie attributes are not applicable. The API rate limiter uses in-process memory storage; configure a shared store before running multiple API instances so limits are consistent across replicas.

## Role-based access

Public registration always creates a customer account, and profile updates cannot change account roles. Create the initial administrator through the backend seed process. Admin navigation and the `/admin` route require a role returned by the authenticated backend; admin APIs independently enforce authorization and return `403` for authenticated customers. Demo Mode does not provide administrator accounts or dashboard access.

Deployment is not performed by this project setup. Live Atlas, SMTP, Cloudinary, and Razorpay credentials and their end-to-end flows remain environment-specific launch checks.

## Product imagery

Replace local showcase imagery under `client/public/images/hero/`, `client/public/images/women/`, and `client/public/images/kids/`. Update the image registry in `client/src/config/media.js` when changing filenames. Product cards and below-the-fold imagery use browser lazy loading.
