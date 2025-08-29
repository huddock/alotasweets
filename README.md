# Orchid Desserts — Christchurch (MVP)

A no-build, vanilla JS Progressive Web App (PWA) that implements a rotating weekly dessert menu, cart/checkout demo, delivery zone selection, and a lightweight admin mock for scheduling.

> Inspired by Crumbl-style experiences, adapted to NZ (Christchurch). Colors: Orchid Purple `#DA70D6`, Pastel Pink `#FFD1DC`, Sage White `#F0F4F0`.

## Run locally (Visual Studio Code)
1. Unzip the project.
2. Open the folder in VS Code.
3. Install the "Live Server" extension (Ritwick Dey) if you don't have it.
4. Right click `index.html` → **Open with Live Server**.
5. The app loads at `http://127.0.0.1:5500` (port may vary).

> Service Worker (PWA) only works on `http://localhost` or `https:`.

## What’s included
- **Rotating Weekly Menu** (ISO week % 4 demo) with countdown to next **Sunday 00:00** (Pacific/Auckland).
- **Cart + Auto Box Discount** (4=5%, 6=8%, 12=12%).
- **Delivery Zones** (Christchurch demo) with fees and ETAs.
- **Checkout (Demo)** — stores order + loyalty points in `localStorage`.
- **Admin Demo** (`/admin`) to tweak rotation buckets. Saves to `localStorage` for demo.
- **PWA**: `manifest.webmanifest` + `sw.js` for offline caching.
- **Design System**: Orchid Purple / Pastel Pink / Sage White.

## Roadmap hooks
Back-end & advanced features are intentionally stubbed so you can attach your own services:
- Payments → Stripe / POLi / Afterpay (buttons are placeholders in MVP).
- Auth → hook to Supabase/Auth0.
- Email/SMS → SendGrid/Twilio on real checkout.
- Database → Replace JSON with PostgreSQL/Redis APIs.
- Analytics → GA4 + Hotjar scripts can be dropped into `index.html` when ready.

## File structure
```
/assets/images      placeholder SVG art
/css/styles.css     design tokens + UI
/js/app.js          app logic
/data/*.json        products, rotation, zones
/admin/index.html   demo scheduler
manifest.webmanifest
sw.js
index.html
```

## NZ Compliance Reminders (non-exhaustive)
- Show GST‑inclusive prices (we do).
- Add Privacy and Cookie notices before launch.
- Ensure NZ Food Safety Act / Fair Trading Act compliance.
- Use TLS 1.3 in production, keep PCI scope minimal via Stripe Elements.
