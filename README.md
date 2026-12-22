# Select Dresses — Luxury Fashion E-Commerce Platform

A modern, luxury storefront and admin console redesigned for **Select Dresses** (Women's Western & Ethnic Wear, Kids Collection Ages 1–12 Years), built with **React, Vite, and Tailwind CSS** and organized for **Node.js, Express, and MongoDB** integration.

## Design System
- **Palette:** Ivory (`#FAF8F5`), Warm Alabaster (`#F3EFE9`), Sand Beige (`#E7DFD3`), Champagne Gold (`#BFA065`), and Obsidian Black (`#121211`).
- **Typography:** `Cormorant Garamond` (editorial display serif) paired with `Plus Jakarta Sans` (clean modern sans-serif).
- **Photography:** All legacy product images were removed and replaced with cohesive, high-resolution local imagery inside `public/images/`.

## Running Locally
```bash
npm install
npm run dev
```
Build for production:
```bash
npm run build
```

## Replacing Placeholder Images with Real Shop Photos
Every image is referenced from a single registry:
1. Drop your actual shop photos into:
   - `public/images/hero/`
   - `public/images/women/`
   - `public/images/kids/`
2. Update the file paths in [`src/config/media.js`](src/config/media.js) (or overwrite the existing filenames).

## Demo Mode Transparency
This frontend currently runs in **Demo Mode** using browser `localStorage` so every feature (search, filters, wishlist, shopping bag, promo codes `SELECT10` / `LUXE20` / `KIDS15`, checkout UI, order confirmation, login/signup, and admin CRUD) can be previewed immediately:
- **No live backend or database** is connected yet.
- **No real payments** are processed during checkout.
- **Demo Admin Preview:** Click **Admin** in the top navigation or use **Preview Admin Dashboard (Demo)** on the Login page (`admin@selectdresses.com` / `admin123`).

## MERN Integration Blueprint
A ready-to-wire Express + Mongoose blueprint is included in `server/`:
- `server/models/Product.js`, `User.js`, `Order.js`
- `server/routes/productRoutes.js`, `authRoutes.js`, `orderRoutes.js`
- `server/server.js` & `server/.env.example`
- Frontend API layer: `src/services/api.js` (activates live REST mode once `VITE_API_BASE_URL` is configured in `.env`).
